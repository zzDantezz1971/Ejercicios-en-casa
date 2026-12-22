"""Firma de distribución (App Store) para la app de iPhone, con la llave de la API de App Store Connect.

Sin un iPhone registrado, Xcode no puede hacer la firma automática de desarrollo; así que en cada compilación:
  crea  -> un certificado de distribución nuevo (con una clave creada aquí), un perfil App Store para la app,
           y los instala en un llavero temporal; escribe en $GITHUB_ENV el nombre del perfil.
  borra -> revoca ese certificado y borra el perfil (Apple solo deja tener unos pocos certificados de distribución;
           revocarlo no afecta a las compilaciones ya subidas, que Apple vuelve a firmar).
Variables: KEY_PATH, KEY_ID, ISSUER, BUNDLE_ID, RUNNER_TEMP, GITHUB_ENV.
"""
import base64, json, os, subprocess, sys, time, urllib.request, uuid

import jwt  # PyJWT

API = 'https://api.appstoreconnect.apple.com/v1'
TMP = os.environ['RUNNER_TEMP']
STATE = os.path.join(TMP, 'firma.json')


def token():
    key = open(os.environ['KEY_PATH']).read()
    now = int(time.time())
    return jwt.encode({'iss': os.environ['ISSUER'], 'iat': now, 'exp': now + 900, 'aud': 'appstoreconnect-v1'},
                      key, algorithm='ES256', headers={'kid': os.environ['KEY_ID'], 'typ': 'JWT'})


def call(method, path, body=None):
    req = urllib.request.Request(API + path, method=method, data=json.dumps(body).encode() if body else None,
                                 headers={'Authorization': 'Bearer ' + token(), 'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req) as r:
            data = r.read()
            return json.loads(data) if data else {}
    except urllib.error.HTTPError as e:
        print(f'{method} {path}: {e.code} {e.read().decode()[:800]}', file=sys.stderr)
        raise


def sh(*cmd):
    subprocess.run(cmd, check=True)


def crea():
    key, csr = os.path.join(TMP, 'dist.key'), os.path.join(TMP, 'dist.csr')
    sh('openssl', 'req', '-new', '-newkey', 'rsa:2048', '-nodes', '-keyout', key, '-out', csr, '-subj', '/CN=Kasa Fit CI')
    csr_txt = open(csr).read()
    cert = call('POST', '/certificates', {'data': {'type': 'certificates', 'attributes': {'certificateType': 'DISTRIBUTION', 'csrContent': csr_txt}}})['data']
    state = {'cert': cert['id']}
    json.dump(state, open(STATE, 'w'))
    der = os.path.join(TMP, 'dist.cer')
    open(der, 'wb').write(base64.b64decode(cert['attributes']['certificateContent']))
    pem, p12 = os.path.join(TMP, 'dist.pem'), os.path.join(TMP, 'dist.p12')
    sh('openssl', 'x509', '-inform', 'DER', '-in', der, '-out', pem)
    pw = uuid.uuid4().hex
    sh('openssl', 'pkcs12', '-export', '-legacy', '-inkey', key, '-in', pem, '-out', p12, '-passout', 'pass:' + pw)
    kc = os.path.join(TMP, 'firma.keychain-db')
    sh('security', 'create-keychain', '-p', pw, kc)
    sh('security', 'set-keychain-settings', '-lut', '21600', kc)
    sh('security', 'unlock-keychain', '-p', pw, kc)
    sh('security', 'import', p12, '-k', kc, '-P', pw, '-T', '/usr/bin/codesign', '-T', '/usr/bin/security')
    sh('security', 'set-key-partition-list', '-S', 'apple-tool:,apple:,codesign:', '-s', '-k', pw, kc)
    found = subprocess.run(['security', 'list-keychains', '-d', 'user'], capture_output=True, text=True).stdout.split()
    sh('security', 'list-keychains', '-d', 'user', '-s', kc, *[k.strip('"') for k in found])
    # perfil App Store para la app
    bid = call('GET', f"/bundleIds?filter[identifier]={os.environ['BUNDLE_ID']}")['data']
    bid = next(b for b in bid if b['attributes']['identifier'] == os.environ['BUNDLE_ID'])
    name = f"Kasa Fit CI {int(time.time())}"
    prof = call('POST', '/profiles', {'data': {'type': 'profiles', 'attributes': {'name': name, 'profileType': 'IOS_APP_STORE'},
        'relationships': {'bundleId': {'data': {'type': 'bundleIds', 'id': bid['id']}},
                          'certificates': {'data': [{'type': 'certificates', 'id': cert['id']}]}}}})['data']
    state['profile'] = prof['id']
    json.dump(state, open(STATE, 'w'))
    content = base64.b64decode(prof['attributes']['profileContent'])
    for d in ('~/Library/MobileDevice/Provisioning Profiles', '~/Library/Developer/Xcode/UserData/Provisioning Profiles'):
        d = os.path.expanduser(d)
        os.makedirs(d, exist_ok=True)
        open(os.path.join(d, prof['attributes']['uuid'] + '.mobileprovision'), 'wb').write(content)
    with open(os.environ['GITHUB_ENV'], 'a') as f:
        f.write(f'IOS_PROFILE={name}\n')
    print('Certificado y perfil listos:', name)


def borra():
    if not os.path.exists(STATE):
        return
    state = json.load(open(STATE))
    for kind in ('profiles', 'certificates'):
        i = state.get('profile' if kind == 'profiles' else 'cert')
        if i:
            try:
                call('DELETE', f'/{kind}/{i}')
                print('Borrado', kind, i)
            except Exception:
                pass
    subprocess.run(['security', 'delete-keychain', os.path.join(TMP, 'firma.keychain-db')])


{'crea': crea, 'borra': borra}[sys.argv[1]]()
