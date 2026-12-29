package cat.exercicisacasa.app;

import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.net.Uri;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.drawable.Drawable;
import android.util.Base64;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.media.audiofx.LoudnessEnhancer;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.view.Window;
import androidx.annotation.RequiresApi;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.play.core.appupdate.AppUpdateInfo;
import com.google.android.play.core.appupdate.AppUpdateManager;
import com.google.android.play.core.appupdate.AppUpdateManagerFactory;
import com.google.android.play.core.appupdate.AppUpdateOptions;
import com.google.android.play.core.install.model.AppUpdateType;
import com.google.android.play.core.install.model.UpdateAvailability;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.security.MessageDigest;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Locale;

/**
 * Funciones de Android que la web no tiene:
 * - pausar o bajar la música de otras apps (Spotify, la radio...) mientras la app habla o pita: se pide el foco de
 *   audio transitorio («se puede bajar» o no) y Android pausa o baja las demás; al soltarlo, vuelven;
 * - la voz amplificada: el motor de voz del móvil escribe la frase en un archivo y se reproduce con un refuerzo de
 *   volumen (LoudnessEnhancer), para que se oiga por encima de la música bajada;
 * - el color de las barras del sistema (fondo e iconos) según el tema claro u oscuro de la app;
 * - abrir Spotify (o, si no está, la app de música del móvil);
 * - cerrar la app de verdad al salir con «atrás» (también desaparece de las apps recientes).
 */
@CapacitorPlugin(name = "KasaNative")
public class KasaNativePlugin extends Plugin {

    private static final String SPOTIFY = "com.spotify.music";

    private AudioManager audio;
    private AudioFocusRequest focusDuck;
    private AudioFocusRequest focusPause;
    private AudioFocusRequest focus;
    private final AudioManager.OnAudioFocusChangeListener onChange = (change) -> { };

    private AudioManager audio() {
        if (audio == null) audio = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
        return audio;
    }

    /** Foco de audio transitorio: con pause, las demás apps se paran; si no, bajan el volumen. */
    @RequiresApi(Build.VERSION_CODES.O)
    private AudioFocusRequest focusRequest(boolean pause) {
        AudioFocusRequest r = pause ? focusPause : focusDuck;
        if (r == null) {
            AudioAttributes attrs = new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ASSISTANCE_NAVIGATION_GUIDANCE)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                .build();
            r = new AudioFocusRequest.Builder(pause ? AudioManager.AUDIOFOCUS_GAIN_TRANSIENT : AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
                .setAudioAttributes(attrs)
                .setOnAudioFocusChangeListener(onChange)
                .build();
            if (pause) focusPause = r; else focusDuck = r;
        }
        return r;
    }

    @PluginMethod
    public void duck(PluginCall call) {
        boolean pause = Boolean.TRUE.equals(call.getBoolean("pause", false));
        int gain = pause ? AudioManager.AUDIOFOCUS_GAIN_TRANSIENT : AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK;
        AudioManager am = audio();
        if (am != null) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                // el mismo oyente en los dos: pedir el otro sustituye al que se tenía (de «bajar» a «pausar»)
                focus = focusRequest(pause);
                am.requestAudioFocus(focus);
            } else {
                am.requestAudioFocus(onChange, AudioManager.STREAM_MUSIC, gain);
            }
        }
        call.resolve();
    }

    @PluginMethod
    public void release(PluginCall call) {
        AudioManager am = audio();
        if (am != null) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                if (focus != null) am.abandonAudioFocusRequest(focus);
            } else {
                am.abandonAudioFocus(onChange);
            }
        }
        call.resolve();
    }

    /**
     * Identificador del móvil para los códigos de acceso (ANDROID_ID: es propio de esta app y de este móvil, y se
     * mantiene al reinstalar). La app lo cifra antes de enviarlo al servidor de activaciones.
     */
    @PluginMethod
    public void deviceId(PluginCall call) {
        String id = Settings.Secure.getString(getContext().getContentResolver(), Settings.Secure.ANDROID_ID);
        JSObject r = new JSObject();
        r.put("id", id == null ? "" : id);
        call.resolve(r);
    }

    /** Cierra la app y la quita de las apps recientes (con «atrás» desde Inicio). */
    @PluginMethod
    public void closeApp(PluginCall call) {
        call.resolve();
        getActivity().runOnUiThread(() -> {
            stopAll();
            getActivity().finishAndRemoveTask();
        });
    }

    @PluginMethod
    public void setBars(PluginCall call) {
        final boolean light = Boolean.TRUE.equals(call.getBoolean("light", false));
        int parsed;
        try {
            parsed = Color.parseColor(call.getString("color", "#0A0D12"));
        } catch (IllegalArgumentException e) {
            parsed = light ? Color.parseColor("#F3F5F9") : Color.parseColor("#0A0D12");
        }
        final int color = parsed;
        getActivity().runOnUiThread(() -> {
            Window w = getActivity().getWindow();
            // las barras son transparentes (de extremo a extremo, MainActivity) y el contenido va separado de ellas con un
            // margen: lo que se ve detrás de ellas es el fondo de la ventana, del color de la app
            MainActivity.paintBehindBars(getActivity(), color);
            WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(w, w.getDecorView());
            bars.setAppearanceLightStatusBars(light);
            bars.setAppearanceLightNavigationBars(light);
        });
        call.resolve();
    }

    private boolean hasSpotify() {
        try {
            getContext().getPackageManager().getPackageInfo(SPOTIFY, 0);
            return true;
        } catch (PackageManager.NameNotFoundException e) {
            return false;
        }
    }

    @PluginMethod
    public void musicApp(PluginCall call) {
        JSObject r = new JSObject();
        r.put("spotify", hasSpotify());
        call.resolve(r);
    }

    @PluginMethod
    public void openMusic(PluginCall call) {
        JSObject r = new JSObject();
        Context ctx = getContext();
        Intent i = hasSpotify() ? ctx.getPackageManager().getLaunchIntentForPackage(SPOTIFY) : null;
        if (i == null) i = Intent.makeMainSelectorActivity(Intent.ACTION_MAIN, Intent.CATEGORY_APP_MUSIC);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            ctx.startActivity(i);
            r.put("opened", true);
        } catch (ActivityNotFoundException e) {
            r.put("opened", false);
        }
        call.resolve(r);
    }

    /** Apps de música conocidas (por si no ofrecen el servicio de reproducción que se busca). */
    private static final String[] KNOWN_MUSIC = { SPOTIFY, "com.google.android.apps.youtube.music", "com.amazon.mp3", "deezer.android.app",
        "com.apple.android.music", "com.aspiro.tidal", "com.soundcloud.android", "com.sec.android.app.music" };

    /**
     * Apps de música instaladas: las que reproducen música para otras (servicio MediaBrowserService), la de música
     * del sistema y las conocidas. Solo las que se pueden abrir. Para cada una: paquete, nombre e icono (PNG pequeño).
     */
    @PluginMethod
    public void musicApps(PluginCall call) {
        PackageManager pm = getContext().getPackageManager();
        Map<String, Boolean> pkgs = new LinkedHashMap<>();
        for (String k : KNOWN_MUSIC) pkgs.put(k, true);
        try {
            for (ResolveInfo ri : pm.queryIntentServices(new Intent("android.media.browse.MediaBrowserService"), 0))
                if (ri.serviceInfo != null) pkgs.put(ri.serviceInfo.packageName, true);
        } catch (RuntimeException ignored) { }
        try {
            for (ResolveInfo ri : pm.queryIntentActivities(Intent.makeMainSelectorActivity(Intent.ACTION_MAIN, Intent.CATEGORY_APP_MUSIC), 0))
                if (ri.activityInfo != null) pkgs.put(ri.activityInfo.packageName, true);
        } catch (RuntimeException ignored) { }
        JSArray out = new JSArray();
        String self = getContext().getPackageName();
        for (String pkg : pkgs.keySet()) {
            if (pkg.equals(self)) continue;
            Intent launch = pm.getLaunchIntentForPackage(pkg);
            if (launch == null) continue;
            try {
                CharSequence label = pm.getApplicationLabel(pm.getApplicationInfo(pkg, 0));
                JSObject o = new JSObject();
                o.put("package", pkg);
                o.put("label", label == null ? pkg : label.toString());
                String ic = iconPng(pm.getApplicationIcon(pkg));
                if (ic != null) o.put("icon", ic);
                out.put(o);
            } catch (PackageManager.NameNotFoundException ignored) { }
        }
        JSObject r = new JSObject();
        r.put("apps", out);
        call.resolve(r);
    }

    /** Icono de una app como PNG pequeño (data URL), para ponerlo en el botón. */
    private static String iconPng(Drawable d) {
        try {
            int size = 72;
            Bitmap b = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
            Canvas c = new Canvas(b);
            d.setBounds(0, 0, size, size);
            d.draw(c);
            ByteArrayOutputStream bos = new ByteArrayOutputStream();
            b.compress(Bitmap.CompressFormat.PNG, 100, bos);
            return "data:image/png;base64," + Base64.encodeToString(bos.toByteArray(), Base64.NO_WRAP);
        } catch (RuntimeException e) {
            return null;
        }
    }

    /** Abre una app concreta (la de música elegida). */
    @PluginMethod
    public void openApp(PluginCall call) {
        JSObject r = new JSObject();
        String pkg = call.getString("package", "");
        Intent i = pkg == null || pkg.isEmpty() ? null : getContext().getPackageManager().getLaunchIntentForPackage(pkg);
        boolean ok = false;
        if (i != null) {
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            try { getContext().startActivity(i); ok = true; } catch (ActivityNotFoundException ignored) { }
        }
        r.put("opened", ok);
        call.resolve(r);
    }

    /** Abre la pantalla del móvil para instalar voces (datos de voz del motor); si no la hay, los ajustes de texto a voz. */
    @PluginMethod
    public void openVoiceInstall(PluginCall call) {
        JSObject r = new JSObject();
        Context ctx = getContext();
        boolean ok = false;
        // con «pkg»: un motor de voz concreto (p. ej., AhoTTS para gallego o euskera). Si no está, su ficha de Google
        // Play; si ya está, su pantalla para descargar voces (o, si no la tiene, la app sin más)
        String pkg = call.getString("pkg", null);
        if (pkg != null) {
            boolean installed;
            try { ctx.getPackageManager().getPackageInfo(pkg, 0); installed = true; } catch (PackageManager.NameNotFoundException e) { installed = false; }
            Intent[] tries = installed
                ? new Intent[] { new Intent(TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA).setPackage(pkg), ctx.getPackageManager().getLaunchIntentForPackage(pkg) }
                : new Intent[] { new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + pkg)), new Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=" + pkg)) };
            for (Intent i : tries) {
                if (i == null) continue;
                try {
                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(i);
                    r.put("opened", true);
                    r.put("installed", installed);
                    call.resolve(r);
                    return;
                } catch (ActivityNotFoundException | SecurityException e) { /* la siguiente */ }
            }
        }
        // con «store»: busca esa app en Google Play (p. ej., un motor de voz con el idioma que falta)
        String store = call.getString("store", null);
        if (store != null) {
            for (String url : new String[] { "market://search?q=" + Uri.encode(store) + "&c=apps", "https://play.google.com/store/search?q=" + Uri.encode(store) + "&c=apps" }) {
                try {
                    Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(i);
                    r.put("opened", true);
                    call.resolve(r);
                    return;
                } catch (ActivityNotFoundException e) { /* la siguiente */ }
            }
        }
        for (String action : new String[] { TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA, "com.android.settings.TTS_SETTINGS" }) {
            try {
                Intent i = new Intent(action);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(i);
                ok = true;
                break;
            } catch (ActivityNotFoundException e) { /* la siguiente */ }
        }
        r.put("opened", ok);
        call.resolve(r);
    }

    // ---------- motores de voz para el idioma ----------

    /**
     * Pregunta a cada motor de voz instalado (Google, AhoTTS…) si tiene el idioma: se arranca cada motor, se le
     * pregunta y se apaga. Devuelve, por motor: paquete, nombre, si es el del móvil, la respuesta a «¿tienes este
     * idioma?» (isLanguageAvailable: 0, 1 o 2 = sí; -1 = faltan los datos; -2 = no), el idioma con que hay que
     * pedírselo y sus voces de ese idioma (instalada o no, y si necesita internet). No cambia el motor del móvil.
     */
    @PluginMethod
    public void voiceStatus(PluginCall call) {
        final Locale loc = Locale.forLanguageTag(call.getString("lang", "es-ES"));
        PackageManager pm = getContext().getPackageManager();
        List<ResolveInfo> found = pm.queryIntentServices(new Intent(TextToSpeech.Engine.INTENT_ACTION_TTS_SERVICE), 0);
        final List<String[]> engines = new ArrayList<>();
        for (ResolveInfo ri : found) {
            if (ri.serviceInfo == null) continue;
            CharSequence label = ri.loadLabel(pm);
            engines.add(new String[] { ri.serviceInfo.packageName, label == null ? ri.serviceInfo.packageName : label.toString() });
        }
        String def = null;
        try { def = android.provider.Settings.Secure.getString(getContext().getContentResolver(), "tts_default_synth"); } catch (RuntimeException ignored) { }
        final String defEngine = def;
        final JSArray out = new JSArray();
        main.post(() -> probe(engines, 0, loc, defEngine, out, call));
    }

    private void probe(List<String[]> engines, int i, Locale loc, String defEngine, JSArray out, PluginCall call) {
        if (i >= engines.size()) {
            JSObject r = new JSObject();
            r.put("engines", out);
            r.put("default", defEngine == null ? "" : defEngine);
            call.resolve(r);
            return;
        }
        final String pkg = engines.get(i)[0], label = engines.get(i)[1];
        final TextToSpeech[] holder = new TextToSpeech[1];
        final boolean[] done = { false };
        final JSObject e = new JSObject();
        e.put("engine", pkg);
        e.put("label", label);
        e.put("isDefault", pkg.equals(defEngine));
        // si un motor no contesta en 5 s, el siguiente
        final Runnable timeout = () -> {
            if (done[0]) return;
            done[0] = true;
            try { if (holder[0] != null) holder[0].shutdown(); } catch (RuntimeException ignored) { }
            e.put("avail", -9);
            out.put(e);
            probe(engines, i + 1, loc, defEngine, out, call);
        };
        main.postDelayed(timeout, 5000);
        holder[0] = new TextToSpeech(getContext(), (status) -> main.post(() -> {
            if (done[0]) return;
            done[0] = true;
            main.removeCallbacks(timeout);
            TextToSpeech t = holder[0];
            int avail = -9;
            String useTag = loc.toLanguageTag();
            JSArray voices = new JSArray();
            try {
                if (status == TextToSpeech.SUCCESS && t != null) {
                    avail = t.isLanguageAvailable(loc);
                    if (avail < TextToSpeech.LANG_AVAILABLE) {
                        Locale only = new Locale(loc.getLanguage());
                        int a2 = t.isLanguageAvailable(only);
                        if (a2 > avail) { avail = a2; useTag = only.toLanguageTag(); }
                    }
                    try {
                        java.util.Set<Voice> vs = t.getVoices();
                        if (vs != null) for (Voice v : vs) {
                            Locale vl = v.getLocale();
                            if (vl == null || !sameLang(vl, loc)) continue;
                            JSObject o = new JSObject();
                            o.put("name", v.getName());
                            o.put("lang", vl.toLanguageTag());
                            java.util.Set<String> f = v.getFeatures();
                            o.put("installed", f == null || !f.contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED));
                            o.put("network", v.isNetworkConnectionRequired());
                            voices.put(o);
                            if (avail < TextToSpeech.LANG_AVAILABLE) useTag = vl.toLanguageTag();
                        }
                    } catch (RuntimeException ignored) { }
                }
            } catch (RuntimeException ignored) { }
            try { if (t != null) t.shutdown(); } catch (RuntimeException ignored) { }
            e.put("avail", avail);
            e.put("locale", useTag);
            e.put("voices", voices);
            out.put(e);
            probe(engines, i + 1, loc, defEngine, out, call);
        }), pkg);
    }

    /** ¿Mismo idioma? (gl = glg, eu = eus: algunos motores usan el código de tres letras) */
    private static boolean sameLang(Locale a, Locale b) {
        if (a.getLanguage().equalsIgnoreCase(b.getLanguage())) return true;
        try { return a.getISO3Language().equalsIgnoreCase(b.getISO3Language()); } catch (RuntimeException e) { return false; }
    }

    // ---------- voz amplificada ----------

    /** Refuerzo de volumen de la voz, en milésimas de decibelio (+10 dB). El efecto ya limita para que no sature. */
    private static final int LOUD_GAIN_MB = 1000;

    private static class Phrase {
        final String text, lang, voice;
        final float rate;
        final boolean loud;
        final PluginCall call;
        File file;
        /** Dicha directamente por el motor (sin archivo ni refuerzo): para motores que no son el del móvil. */
        boolean direct;
        /** Ya estaba guardada (otro motor): se reproduce el archivo, sin esperar al motor. No se borra al acabar. */
        File cached;
        Phrase(String text, String lang, String voice, float rate, boolean loud, PluginCall call) {
            this.text = text; this.lang = lang; this.voice = voice; this.rate = rate; this.loud = loud; this.call = call;
        }
    }

    private final Handler main = new Handler(Looper.getMainLooper());
    private TextToSpeech tts;
    /** Motor con que se ha arrancado tts (null = el del móvil). */
    private String ttsEngine;
    /** 0 = arrancando, 1 = listo, -1 = no hay motor de voz. */
    private int ttsState = 0;
    private final ArrayDeque<Phrase> phrases = new ArrayDeque<>();
    private Phrase current;
    private MediaPlayer player;
    private LoudnessEnhancer enhancer;
    private int utterances = 0;

    private void startTts() {
        if (tts != null) return;
        TextToSpeech.OnInitListener onInit = (status) -> main.post(() -> {
            ttsState = status == TextToSpeech.SUCCESS ? 1 : -1;
            if (ttsState == 1) {
                tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override public void onStart(String id) { }
                    @Override public void onDone(String id) { main.post(() -> synthesized(id, true)); }
                    @Override public void onError(String id) { main.post(() -> synthesized(id, false)); }
                    @Override public void onError(String id, int code) { main.post(() -> synthesized(id, false)); }
                });
            }
            next();
        });
        tts = ttsEngine == null ? new TextToSpeech(getContext(), onInit) : new TextToSpeech(getContext(), onInit, ttsEngine);
    }

    /** Cambia de motor de voz (null = el del móvil): se apaga el que había y se arrancará el nuevo. */
    private void useEngine(String engine) {
        if (engine == null ? ttsEngine == null : engine.equals(ttsEngine)) return;
        stopAll();
        if (tts != null) { try { tts.shutdown(); } catch (RuntimeException ignored) { } tts = null; }
        ttsState = 0;
        ttsEngine = engine;
    }

    @PluginMethod
    public void speakLoud(PluginCall call) {
        String text = call.getString("text", "");
        Float rate = call.getFloat("rate", 1.0f);
        // loud = false: el mismo camino (para usar otro motor de voz), pero sin el refuerzo de volumen
        Phrase p = new Phrase(text == null ? "" : text, call.getString("lang", "es-ES"), call.getString("voice", null),
            rate == null ? 1.0f : rate, !Boolean.FALSE.equals(call.getBoolean("loud", true)), call);
        boolean queue = Boolean.TRUE.equals(call.getBoolean("queue", false));
        String engine = call.getString("engine", null);
        main.post(() -> {
            useEngine(engine);
            if (!queue) stopAll();
            phrases.add(p);
            startTts();
            next();
        });
    }

    /**
     * Arranca ya el motor de voz (p. ej., AhoTTS), para que la primera frase no tenga que esperar a que cargue sus
     * voces, que puede tardar bastante.
     */
    @PluginMethod
    public void warmVoice(PluginCall call) {
        String engine = call.getString("engine", null);
        main.post(() -> {
            useEngine(engine);
            startTts();
        });
        call.resolve();
    }

    // ---- Frases guardadas (otro motor de voz, p. ej. AhoTTS para gallego y euskera) ----
    // AhoTTS tarda en preparar cada frase. Las que se repiten (cuenta atrás, cambio de lado, las de cada entrenamiento)
    // se preparan en segundo plano con un segundo motor y se guardan; luego se reproducen al instante.
    // Mientras la app habla, se espera: el segundo motor no compite con la voz.

    private static class CacheItem {
        final String text, lang, voice; final float rate;
        CacheItem(String text, String lang, String voice, float rate) { this.text = text; this.lang = lang; this.voice = voice; this.rate = rate; }
    }
    private TextToSpeech cacheTts;
    private String cacheEngine;
    private int cacheState = 0; // 0 = arrancando, 1 = listo, -1 = no va
    private final ArrayDeque<CacheItem> cacheQueue = new ArrayDeque<>();
    private CacheItem caching;
    private File cachingTmp;
    private int cacheIds = 0;

    private File cacheDir() {
        File d = new File(getContext().getCacheDir(), "veu-guardada");
        if (!d.isDirectory()) d.mkdirs();
        return d;
    }

    /** Como mucho unas 400 frases guardadas: si hay más, se borran las más antiguas. */
    private void pruneCache() {
        File[] fs = cacheDir().listFiles();
        if (fs == null || fs.length <= 400) return;
        java.util.Arrays.sort(fs, (a, b) -> Long.compare(a.lastModified(), b.lastModified()));
        for (int i = 0; i < fs.length - 300; i++) fs[i].delete();
    }

    /** Archivo guardado de una frase: depende del motor, la voz, el idioma, la velocidad y el texto. */
    private File cachedFile(String engine, String voice, String lang, float rate, String text) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-1");
            byte[] h = md.digest((engine + "|" + voice + "|" + lang + "|" + rate + "|" + text).getBytes("UTF-8"));
            StringBuilder b = new StringBuilder();
            for (byte x : h) b.append(String.format("%02x", x));
            return new File(cacheDir(), b + ".wav");
        } catch (Exception e) {
            return null;
        }
    }

    @PluginMethod
    public void precache(PluginCall call) {
        String engine = call.getString("engine", null);
        String lang = call.getString("lang", "es-ES");
        String voice = call.getString("voice", null);
        JSArray items = call.getArray("items");
        call.resolve();
        if (engine == null || items == null) return;
        final List<CacheItem> list = new ArrayList<>();
        try {
            for (int i = 0; i < items.length(); i++) {
                org.json.JSONObject o = items.getJSONObject(i);
                list.add(new CacheItem(o.optString("text", ""), lang, voice, (float) o.optDouble("rate", 1.0)));
            }
        } catch (Exception ignored) { }
        main.post(() -> {
            if (!engine.equals(cacheEngine)) {
                // otro motor: lo que había a medias ya no sirve
                cacheQueue.clear();
                if (cacheTts != null) { try { cacheTts.shutdown(); } catch (RuntimeException ignored) { } cacheTts = null; }
                caching = null;
                cacheState = 0;
                cacheEngine = engine;
            }
            cacheQueue.addAll(list);
            pruneCache();
            if (cacheTts == null) {
                cacheTts = new TextToSpeech(getContext(), (status) -> main.post(() -> {
                    cacheState = status == TextToSpeech.SUCCESS ? 1 : -1;
                    if (cacheState == 1) {
                        cacheTts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                            @Override public void onStart(String id) { }
                            @Override public void onDone(String id) { main.post(() -> cached(id, true)); }
                            @Override public void onError(String id) { main.post(() -> cached(id, false)); }
                            @Override public void onError(String id, int code) { main.post(() -> cached(id, false)); }
                        });
                    }
                    cacheNext();
                }), engine);
            } else cacheNext();
        });
    }

    /** Prepara la siguiente frase de la lista (si la app no está hablando). */
    private void cacheNext() {
        if (cacheState < 0) { cacheQueue.clear(); return; }
        if (caching != null || cacheState != 1) return;
        // mientras habla, se espera
        if (current != null || !phrases.isEmpty()) { main.postDelayed(this::cacheNext, 700); return; }
        CacheItem it;
        File out;
        do {
            it = cacheQueue.poll();
            if (it == null) return;
            out = cachedFile(cacheEngine, it.voice, it.lang, it.rate, it.text);
        } while (out == null || it.text.isEmpty() || (out.exists() && out.length() > 0));
        caching = it;
        try {
            Locale loc = Locale.forLanguageTag(it.lang);
            if (cacheTts.setLanguage(loc) < TextToSpeech.LANG_AVAILABLE) cacheTts.setLanguage(new Locale(loc.getLanguage()));
            if (it.voice != null) {
                for (Voice v : cacheTts.getVoices()) {
                    if (it.voice.equals(v.getName())) { cacheTts.setVoice(v); break; }
                }
            }
            cacheTts.setSpeechRate(it.rate);
            cachingTmp = new File(out.getPath() + ".tmp");
            final String id = "g" + (++cacheIds);
            if (cacheTts.synthesizeToFile(it.text, new Bundle(), cachingTmp, id) != TextToSpeech.SUCCESS) { cached(id, false); return; }
            // si el motor no avisa, se pasa a la siguiente
            final CacheItem mine = it;
            main.postDelayed(() -> { if (caching == mine) cached(id, false); }, 30000);
        } catch (Exception e) {
            caching = null;
            main.post(this::cacheNext);
        }
    }

    private void cached(String id, boolean ok) {
        if (caching == null || !("g" + cacheIds).equals(id)) return;
        File out = cachedFile(cacheEngine, caching.voice, caching.lang, caching.rate, caching.text);
        if (ok && cachingTmp != null && cachingTmp.length() > 0 && out != null) cachingTmp.renameTo(out);
        else if (cachingTmp != null) cachingTmp.delete();
        caching = null;
        cachingTmp = null;
        main.post(this::cacheNext);
    }

    /**
     * Actualitzacions de Google Play (In-App Updates): si Google Play té una versió més nova, ensenya la seva pantalla
     * «Actualització disponible» amb el botó «Actualitza». Si l'usuari la tanca, no es torna a ensenyar per a la
     * mateixa versió fins l'endemà. Si havia començat a actualitzar i havia sortit, es continua.
     * Fora de Google Play (APK de prova) no fa res.
     */
    @PluginMethod
    public void checkUpdate(PluginCall call) {
        final android.app.Activity act = getActivity();
        if (act == null) { call.resolve(); return; }
        final AppUpdateManager mgr;
        try { mgr = AppUpdateManagerFactory.create(getContext()); }
        catch (Throwable e) { call.resolve(); return; }
        final android.content.SharedPreferences sp = getContext().getSharedPreferences("kasa_update", Context.MODE_PRIVATE);
        mgr.getAppUpdateInfo().addOnSuccessListener(info -> {
            JSObject r = new JSObject();
            int st = info.updateAvailability();
            boolean seguir = st == UpdateAvailability.DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS;
            boolean hiHa = st == UpdateAvailability.UPDATE_AVAILABLE && info.isUpdateTypeAllowed(AppUpdateType.IMMEDIATE);
            int code = info.availableVersionCode();
            boolean ajornada = code == sp.getInt("code", -1) && System.currentTimeMillis() - sp.getLong("t", 0) < 24L * 3600 * 1000;
            r.put("available", hiHa || seguir);
            r.put("version", code);
            if (seguir || (hiHa && !ajornada)) {
                sp.edit().putInt("code", code).putLong("t", System.currentTimeMillis()).apply();
                try {
                    mgr.startUpdateFlow(info, act, AppUpdateOptions.defaultOptions(AppUpdateType.IMMEDIATE));
                    r.put("shown", true);
                } catch (Throwable e) { r.put("shown", false); }
            } else r.put("shown", false);
            call.resolve(r);
        }).addOnFailureListener(e -> call.resolve());
    }

    @PluginMethod
    public void stopLoud(PluginCall call) {
        main.post(this::stopAll);
        call.resolve();
    }

    /** Siguiente frase de la cola (si no se está diciendo otra). */
    private void next() {
        if (current != null || phrases.isEmpty() || ttsState == 0) return;
        Phrase p = phrases.poll();
        if (ttsState < 0) {
            p.call.reject("Sin motor de voz");
            next();
            return;
        }
        current = p;
        try {
            Locale loc = Locale.forLanguageTag(p.lang);
            if (tts.setLanguage(loc) < TextToSpeech.LANG_AVAILABLE) tts.setLanguage(new Locale(loc.getLanguage()));
            if (p.voice != null) {
                for (Voice v : tts.getVoices()) {
                    if (p.voice.equals(v.getName())) { tts.setVoice(v); break; }
                }
            }
            tts.setSpeechRate(p.rate);
            String id = "k" + (++utterances);
            if (ttsEngine != null) {
                File c = cachedFile(ttsEngine, p.voice, p.lang, p.rate, p.text);
                if (c != null && c.exists() && c.length() > 0) {
                    // ya guardada: suena al instante (y con el refuerzo de volumen)
                    p.cached = c;
                    c.setLastModified(System.currentTimeMillis());
                    play(c);
                    return;
                }
            }
            int r;
            if (ttsEngine != null) {
                // otro motor (AhoTTS...): que hable él directamente. Así empieza a sonar en cuanto tiene el principio,
                // en vez de esperar a escribir toda la frase en un archivo (con algunos motores, eso tarda o no acaba nunca)
                p.direct = true;
                r = tts.speak(p.text, TextToSpeech.QUEUE_FLUSH, new Bundle(), id);
            } else {
                p.file = new File(getContext().getCacheDir(), "voz-" + utterances + ".wav");
                r = tts.synthesizeToFile(p.text, new Bundle(), p.file, id);
            }
            if (r != TextToSpeech.SUCCESS) { finish(false); return; }
            // si el motor no avisa de que ha acabado, la cola no se queda parada para siempre
            final Phrase mine = p;
            main.postDelayed(() -> {
                if (current != mine) return;
                try { tts.stop(); } catch (RuntimeException ignored) { }
                finish(false);
            }, 15000 + 120L * p.text.length());
        } catch (Exception e) {
            finish(false);
        }
    }

    /** El motor de voz ha acabado de escribir el archivo: se reproduce con el refuerzo de volumen. */
    private void synthesized(String id, boolean ok) {
        if (current == null || !("k" + utterances).equals(id)) return;
        if (!ok || current.direct) { finish(ok); return; }
        play(current.file);
    }

    /** Reproduce el archivo de la frase actual (con el refuerzo de volumen si toca). */
    private void play(File file) {
        try {
            MediaPlayer mp = new MediaPlayer();
            mp.setAudioAttributes(new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_MEDIA)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                .build());
            mp.setDataSource(file.getPath());
            mp.prepare();
            player = mp;
            if (current.loud) {
                try {
                    enhancer = new LoudnessEnhancer(mp.getAudioSessionId());
                    enhancer.setTargetGain(LOUD_GAIN_MB);
                    enhancer.setEnabled(true);
                } catch (RuntimeException e) {
                    enhancer = null; // este móvil no tiene el efecto: suena al volumen normal
                }
            }
            mp.setOnCompletionListener((m) -> finish(true));
            mp.setOnErrorListener((m, what, extra) -> { finish(false); return true; });
            mp.start();
        } catch (Exception e) {
            finish(false);
        }
    }

    private void releasePlayer() {
        if (enhancer != null) { try { enhancer.release(); } catch (RuntimeException ignored) { } enhancer = null; }
        if (player != null) { try { player.stop(); } catch (RuntimeException ignored) { } player.release(); player = null; }
    }

    /** Acaba la frase actual (bien o mal) y pasa a la siguiente. */
    private void finish(boolean ok) {
        releasePlayer();
        Phrase p = current;
        current = null;
        if (p != null) {
            if (p.file != null) p.file.delete();
            if (ok) p.call.resolve(); else p.call.reject("No se ha podido decir la frase");
        }
        next();
    }

    /** Corta lo que esté diciendo y vacía la cola (las frases cortadas se dan por acabadas). */
    private void stopAll() {
        if (tts != null && ttsState == 1) tts.stop();
        releasePlayer();
        if (current != null) {
            if (current.file != null) current.file.delete();
            current.call.resolve();
            current = null;
        }
        while (!phrases.isEmpty()) phrases.poll().call.resolve();
    }

    @Override
    protected void handleOnDestroy() {
        stopAll();
        if (tts != null) { tts.shutdown(); tts = null; }
        if (cacheTts != null) { try { cacheTts.shutdown(); } catch (RuntimeException ignored) { } cacheTts = null; }
    }
}
