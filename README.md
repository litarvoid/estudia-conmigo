# Estudia conmigo

Web gratuita y sin dependencias para ayudar a estudiar en 2.º de Bachillerato, modalidad General.

Incluye:

- Subida de apuntes en PDF, DOC, DOCX y otros formatos, guardados localmente en el navegador mediante IndexedDB.
- Al subir un archivo, selector para crear resumen, test, tarjetas, conceptos clave o preguntas de repaso desde su contenido.
- Extracción local de texto de PDF, DOCX, PPTX, XLSX, ODT, TXT y formatos similares. Los PDF escaneados sin texto necesitarían OCR.
- Vista previa de PDF, imágenes y archivos de texto; descarga para formatos como Word o PowerPoint.
- Planificador de tareas por asignatura, fecha y prioridad, con una rotación semanal equilibrada.
- Temporizador Pomodoro de 25 minutos de estudio y 5 de descanso.
- Tarjetas de repaso personalizables.
- Cuenta atrás para exámenes.
- Progreso guardado en el navegador mediante `localStorage`.

## Uso local

Abre `index.html` en el navegador. No necesita instalación ni servidor.

## Publicación con GitHub Pages

1. Sube `index.html`, `styles.css`, `app.js` y este `README.md` al repositorio.
2. En GitHub, entra en **Settings → Pages**.
3. En **Build and deployment**, elige **Deploy from a branch**.
4. Selecciona la rama `main` y la carpeta `/ (root)`.
5. Guarda los cambios. GitHub mostrará la dirección pública de la web.

Los datos de tareas, tarjetas, exámenes, sesiones y archivos se guardan solo en el navegador de cada dispositivo. Los apuntes no se suben a GitHub ni a ningún servidor.
