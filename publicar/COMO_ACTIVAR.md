# Activar la publicación directa (sin Metricool)

Los vídeos se publican con la Action **Subir a YouTube, Instagram y TikTok** a partir de `publicar/<red>/<id>.json`. Solo hay que poner las claves en GitHub → repo `bombillazo-videos` → Settings → Secrets and variables → Actions → *New repository secret*.

## YouTube (API de datos de YouTube v3)
1. En https://console.cloud.google.com crea un proyecto, activa **YouTube Data API v3** y crea un **ID de cliente OAuth** de tipo *Aplicación de escritorio*. En la pantalla de consentimiento, pon la app *En producción* (en *Prueba* el token caduca a los 7 días).
2. Consigue un *refresh token* con los permisos `https://www.googleapis.com/auth/youtube.upload` y `https://www.googleapis.com/auth/youtube` iniciando sesión con la cuenta dueña del canal (por ejemplo, con el OAuth Playground de Google usando tu propio ID de cliente).
3. Secretos: `YT_CLIENT_ID`, `YT_CLIENT_SECRET` y `YT_REFRESH_TOKEN`.
4. Comprobación: crea el archivo vacío `publicar/youtube/comprobar` y haz push. En un minuto aparece `publicar/youtube/comprobar.hecho.json` con el nombre del canal o el error.
   - Las miniaturas personalizadas solo funcionan si el canal está verificado.
   - Las apps sin auditar tienen un cupo de unas 6 subidas al día (10.000 unidades), suficiente para 3 Shorts.

## Instagram (API de Instagram con inicio de sesión de Instagram)
1. La cuenta de Instagram debe ser **profesional** (de creador o de empresa).
2. En https://developers.facebook.com crea una app de tipo *Empresa*, añade el producto **Instagram** → *API setup with Instagram login* y conecta la cuenta.
3. Genera el token con los permisos `instagram_business_basic` e `instagram_business_content_publish`.
4. Secretos: `IG_USER_ID` (el ID de la cuenta que muestra el panel) e `IG_TOKEN` (token de larga duración). Ese token dura 60 días: renuévalo antes de que caduque (el panel lo hace con un clic).

## TikTok (Content Posting API)
1. En https://developers.tiktok.com crea una app, añade **Content Posting API** con *Direct Post* y el permiso `video.publish`, y autoriza tu cuenta para obtener el *refresh token*, que dura un año.
2. Secretos: `TT_CLIENT_KEY`, `TT_CLIENT_SECRET` y `TT_REFRESH_TOKEN`.
3. Hasta que TikTok audite la app, los vídeos subidos por API solo pueden ser **privados** (`SELF_ONLY`). Pide la auditoría en el panel. Mientras tanto, el script los sube como privados y puedes hacerlos públicos desde la app de TikTok.
