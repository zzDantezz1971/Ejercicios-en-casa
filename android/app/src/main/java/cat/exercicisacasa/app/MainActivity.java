package cat.exercicisacasa.app;

import android.app.Activity;
import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.view.ViewParent;
import androidx.activity.EdgeToEdge;
import androidx.activity.SystemBarStyle;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

/**
 * De extremo a extremo (como pide Android 15 y Google Play), en todas las versiones de Android: las barras del
 * sistema son transparentes, pero la app no se dibuja debajo de ellas: el contenido se separa con un margen y detrás
 * de las barras se ve el fondo de la ventana, del color de la app; al arrancar, con iconos claros (tema oscuro), y luego la app
 * las cambia según el tema elegido (KasaNativePlugin.setBars).
 */
public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // funciones propias de Android (música, barras del sistema, abrir Spotify): ver KasaNativePlugin
        registerPlugin(KasaNativePlugin.class);
        // Health Connect: guardar los entrenamientos y el peso (si el usuario lo activa): ver KasaHealthPlugin
        registerPlugin(KasaHealthPlugin.class);
        super.onCreate(savedInstanceState);
        // barras transparentes y sin velo (iconos claros al arrancar; KasaNativePlugin.setBars los cambia luego).
        // Después de super.onCreate: antes, la ventana se crearía con el tema del arranque (el de la imagen de
        // bienvenida) y esa imagen se vería detrás de la barra de estado.
        EdgeToEdge.enable(this, SystemBarStyle.dark(Color.TRANSPARENT), SystemBarStyle.dark(Color.TRANSPARENT));

        // el tamaño de letra de Android no cambia la app: siempre al 100 % (las pantallas están pensadas para ese tamaño)
        if (getBridge() != null && getBridge().getWebView() != null) getBridge().getWebView().getSettings().setTextZoom(100);

        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        bars.setAppearanceLightStatusBars(false);
        bars.setAppearanceLightNavigationBars(false);
        // detrás de las barras, el color de la app (y nada del tema del arranque: ni la imagen ni el título)
        paintBehindBars(this, Color.parseColor("#0A0D12"));

        View content = findViewById(android.R.id.content);
        ViewCompat.setOnApplyWindowInsetsListener(content, (v, insets) -> {
            Insets sys = insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            Insets ime = insets.getInsets(WindowInsetsCompat.Type.ime());
            v.setPadding(sys.left, sys.top, sys.right, Math.max(sys.bottom, ime.bottom));
            // la web ya no tiene que dejar sitio a las barras (env(safe-area-inset-*) = 0)
            return WindowInsetsCompat.CONSUMED;
        });
    }

    /**
     * Pinta del color de la app todo lo que queda detrás de las barras del sistema: el fondo de la ventana y cada vista
     * desde el contenido hasta la raíz. Así no se ve nada que venga del tema del arranque (la imagen de bienvenida o el
     * título «Kasa Fit»), sea cual sea el móvil. El título de la ventana, si existe, se oculta.
     */
    static void paintBehindBars(Activity a, int color) {
        a.getWindow().setBackgroundDrawable(new ColorDrawable(color));
        View decor = a.getWindow().getDecorView();
        View title = decor.findViewById(android.R.id.title);
        if (title != null) {
            View box = title.getParent() instanceof View ? (View) title.getParent() : null;
            if (box != null && box != decor && box.findViewById(android.R.id.content) == null) box.setVisibility(View.GONE);
            else title.setVisibility(View.GONE);
        }
        View v = a.findViewById(android.R.id.content);
        while (v != null) {
            v.setBackgroundColor(color);
            ViewParent p = v.getParent();
            v = p instanceof ViewGroup ? (View) p : null;
        }
    }
}
