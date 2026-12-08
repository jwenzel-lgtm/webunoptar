const express = require('express');
const multer = require('multer');
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');

const app = express();
const upload = multer({ dest: '/tmp/uploads/' });

app.use(express.static(__dirname));

app.post('/decode', upload.single('scan'), (req, res) => {
  if (!req.file) return res.status(400).send('No scan uploaded.');

  const xCrosses = parseInt(req.body.xcrosses, 10) || 32;
  const yCrosses = parseInt(req.body.ycrosses, 10) || 46;
  const jobDir = `/tmp/job_${Date.now()}`;

  fs.mkdirSync(jobDir, { recursive: true });
  fs.cpSync(__dirname, jobDir, {
    recursive: true,
    filter: (src) => !src.includes('node_modules') && !src.includes('.git')
  });

  const ext = path.extname(req.file.originalname) || '.png';
  const inputFile = path.join(jobDir, `scan_0001${ext}`);
  const outputFile = path.join(jobDir, 'decoded_output');

  fs.renameSync(req.file.path, inputFile);

  const cmd = `
    cd "${jobDir}" && \
    sed -i 's/#define XCROSSES [0-9]*/#define XCROSSES ${xCrosses}/; s/#define YCROSSES [0-9]*/#define YCROSSES ${yCrosses}/' optar.h && \
    make clean && make && \
    ./unoptar - scan > decoded_output
  `;

  exec(cmd, (err, stdout, stderr) => {
    if (err || !fs.existsSync(outputFile) || fs.statSync(outputFile).size === 0) {
      fs.rmSync(jobDir, { recursive: true, force: true });
      return res.status(500).send(`Decode failed:\n${stderr || err?.message}`);
    }

    res.setHeader('X-Optar-Stats', encodeURIComponent(stderr || stdout));
    res.download(outputFile, 'decoded_output', () => {
      fs.rmSync(jobDir, { recursive: true, force: true });
    });
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Unoptar web app listening on port ${PORT}`));
