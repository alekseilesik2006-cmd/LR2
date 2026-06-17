const videoElement = document.getElementById('videoElement');
const videoSelectBtn = document.getElementById('videoSelectBtn');
const startBtn = document.getElementById('startBtn');
const stopBtn = document.getElementById('stopBtn');
const openBtn = document.getElementById('openBtn');
const statusElement = document.getElementById('status');

let mediaRecorder;
let recordedChunks = [];
let currentStream;

videoSelectBtn.onclick = getVideoSources;
startBtn.onclick = startRecording;
stopBtn.onclick = stopRecording;
openBtn.onclick = openSavedVideo;

async function getVideoSources() {
  const inputSources = await window.electronAPI.getVideoSources();
  const source = await window.electronAPI.showSourceMenu(
    inputSources.map(({ id, name }) => ({ id, name }))
  );

  if (source) {
    await selectSource(source);
  }
}

async function selectSource(source) {
  videoSelectBtn.innerText = source.name;
  statusElement.innerText = `Выбран источник: ${source.name}`;

  if (currentStream) {
    currentStream.getTracks().forEach(track => track.stop());
  }

  const constraints = {
    audio: false,
    video: {
      mandatory: {
        chromeMediaSource: 'desktop',
        chromeMediaSourceId: source.id
      }
    }
  };

  const stream = await navigator.mediaDevices.getUserMedia(constraints);
  currentStream = stream;

  videoElement.srcObject = stream;
  videoElement.muted = true;
  await videoElement.play();

  const options = { mimeType: 'video/webm; codecs=vp9' };
  mediaRecorder = new MediaRecorder(stream, options);
  mediaRecorder.ondataavailable = handleDataAvailable;
  mediaRecorder.onstop = handleStop;
}

function startRecording() {
  if (!mediaRecorder) {
    statusElement.innerText = 'Сначала выберите источник видео.';
    return;
  }

  recordedChunks = [];
  mediaRecorder.start();
  startBtn.classList.add('is-danger');
  startBtn.innerText = 'Запись';
  statusElement.innerText = 'Идет запись видео...';
}

function stopRecording() {
  if (!mediaRecorder || mediaRecorder.state === 'inactive') {
    statusElement.innerText = 'Запись еще не запущена.';
    return;
  }

  mediaRecorder.stop();
  startBtn.classList.remove('is-danger');
  startBtn.innerText = 'Старт';
  statusElement.innerText = 'Запись остановлена. Выберите место сохранения файла.';
}

function handleDataAvailable(event) {
  if (event.data && event.data.size > 0) {
    recordedChunks.push(event.data);
  }
}

async function handleStop() {
  const blob = new Blob(recordedChunks, {
    type: 'video/webm; codecs=vp9'
  });

  const buffer = await blob.arrayBuffer();
  const result = await window.electronAPI.saveVideo(new Uint8Array(buffer));

  if (result && !result.canceled) {
    statusElement.innerText = `Видео сохранено: ${result.filePath}`;
  } else {
    statusElement.innerText = 'Сохранение видео отменено.';
  }
}

async function openSavedVideo() {
  const filePath = await window.electronAPI.openVideo();

  if (!filePath) {
    statusElement.innerText = 'Открытие видео отменено.';
    return;
  }

  if (currentStream) {
    currentStream.getTracks().forEach(track => track.stop());
    currentStream = null;
  }

  videoElement.srcObject = null;
  videoElement.muted = false;
  videoElement.src = `file://${filePath}`;
  await videoElement.play();
  statusElement.innerText = `Открыт файл: ${filePath}`;
}
