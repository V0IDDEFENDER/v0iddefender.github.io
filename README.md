# V0ID DEFENDER website

Project site for V0ID DEFENDER, an antivirus for Windows 11 that is in development.

Plain HTML, CSS and JavaScript with no build step. Open `index.html` through any local web server to run it.

- `void.js`: the black hole in the logo (WebGL)
- `app.js`: the file reader, progress list and malware lookup
- `play.js`: the file challenge, link checker and ransomware simulation
- `trash.js`: the trash can scene. Set `DOWNLOAD_URL` there once an installer exists
- `attack.js`: a condensed copy of MITRE ATT&CK. © The MITRE Corporation. Reproduced and distributed with the permission of The MITRE Corporation.
- `fonts/`: Anybody and Hanken Grotesk, under the SIL Open Font License

When you change a script or the stylesheet, raise the `?v=` number in `index.html` so that browsers fetch the new copy.
