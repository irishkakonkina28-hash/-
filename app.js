const canvas = document.querySelector('#collageCanvas');
const context = canvas.getContext('2d');
const fileInput = document.querySelector('#fileInput');
const assetList = document.querySelector('#assetList');
const canvasEmpty = document.querySelector('#canvasEmpty');
const canvasStage = document.querySelector('#canvasStage');
const canvasWrap = document.querySelector('#canvasWrap');
const projectStatus = document.querySelector('#projectStatus');
const imageCount = document.querySelector('#imageCount');
const scaleRange = document.querySelector('#scaleRange');
const rotationRange = document.querySelector('#rotationRange');
const selectedName = document.querySelector('#selectedName');
const scaleValue = document.querySelector('#scaleValue');
const rotationValue = document.querySelector('#rotationValue');
const gapRange = document.querySelector('#gapRange');
const radiusRange = document.querySelector('#radiusRange');

let items = [];
let selectedId = null;
let background = '#F4F0E8';
let gap = 16;
let cornerRadius = 12;
let zoom = 1;
let dragState = null;
let canvasRatio = 'square';

const ratioSizes = { square: [900, 900], portrait: [900, 1125], story: [900, 1600] };

function resizeCanvas() {
  const [width, height] = ratioSizes[canvasRatio];
  canvas.width = width;
  canvas.height = height;
  draw();
}

function roundedPath(context2d, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  context2d.beginPath();
  context2d.roundRect(x, y, width, height, r);
}

function draw() {
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = background;
  context.fillRect(0, 0, canvas.width, canvas.height);
  items.forEach((item) => {
    const width = item.width * item.scale;
    const height = item.height * item.scale;
    context.save();
    context.translate(item.x + width / 2, item.y + height / 2);
    context.rotate(item.rotation * Math.PI / 180);
    context.shadowColor = 'rgba(16, 19, 19, .15)';
    context.shadowBlur = 16;
    context.shadowOffsetY = 7;
    roundedPath(context, -width / 2, -height / 2, width, height, cornerRadius);
    context.clip();
    context.drawImage(item.image, -width / 2, -height / 2, width, height);
    context.restore();
    if (item.id === selectedId) drawSelection(item, width, height);
  });
  canvasEmpty.classList.toggle('hidden', items.length > 0);
}

function drawSelection(item, width, height) {
  context.save();
  context.translate(item.x + width / 2, item.y + height / 2);
  context.rotate(item.rotation * Math.PI / 180);
  context.strokeStyle = '#101313';
  context.lineWidth = 3;
  context.setLineDash([7, 5]);
  context.strokeRect(-width / 2 - 5, -height / 2 - 5, width + 10, height + 10);
  context.restore();
}

function fitImage(image) {
  const maxWidth = canvas.width * .48;
  const maxHeight = canvas.height * .48;
  const scale = Math.min(maxWidth / image.naturalWidth, maxHeight / image.naturalHeight, 1);
  return { width: image.naturalWidth * scale, height: image.naturalHeight * scale, scale: 1 };
}

function addFiles(files) {
  [...files].filter((file) => file.type.startsWith('image/')).forEach((file, index) => {
    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => {
        const fitted = fitImage(image);
        const item = { id: crypto.randomUUID(), name: file.name, size: file.size, image, ...fitted, x: (canvas.width - fitted.width) / 2 + index * 18, y: (canvas.height - fitted.height) / 2 + index * 18, rotation: (index % 3 - 1) * 3, scale: 1 };
        items.push(item);
        selectItem(item.id);
        renderAssets();
        projectStatus.textContent = `${items.length} фото в проекте`;
        draw();
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function selectItem(id) {
  selectedId = id;
  const item = items.find((entry) => entry.id === id);
  const enabled = Boolean(item);
  scaleRange.disabled = !enabled;
  rotationRange.disabled = !enabled;
  selectedName.textContent = item ? item.name : 'Ничего не выбрано';
  if (item) {
    scaleRange.value = Math.round(item.scale * 100);
    rotationRange.value = item.rotation;
    scaleValue.textContent = `${scaleRange.value}%`;
    rotationValue.textContent = `${item.rotation}°`;
  }
  renderAssets();
  draw();
}

function renderAssets() {
  imageCount.textContent = items.length;
  if (!items.length) {
    assetList.innerHTML = '<div class="empty-assets"><span>○</span><p>Загруженные фото<br>появятся здесь</p></div>';
    return;
  }
  assetList.innerHTML = items.map((item) => `<div class="asset-item ${item.id === selectedId ? 'selected' : ''}" data-id="${item.id}"><img class="asset-thumb" src="${item.image.src}" alt=""><div class="asset-info"><div class="asset-name">${item.name}</div><div class="asset-size">${Math.round(item.size / 1024)} KB</div></div><button class="asset-remove" data-remove="${item.id}" type="button">×</button></div>`).join('');
}

function pointerPosition(event) {
  const rect = canvas.getBoundingClientRect();
  return { x: (event.clientX - rect.left) * canvas.width / rect.width, y: (event.clientY - rect.top) * canvas.height / rect.height };
}

function hitTest(point) {
  return [...items].reverse().find((item) => {
    const width = item.width * item.scale;
    const height = item.height * item.scale;
    return point.x >= item.x && point.x <= item.x + width && point.y >= item.y && point.y <= item.y + height;
  });
}

canvas.addEventListener('pointerdown', (event) => {
  const point = pointerPosition(event);
  const item = hitTest(point);
  selectItem(item?.id || null);
  if (!item) return;
  const width = item.width * item.scale;
  const height = item.height * item.scale;
  dragState = { item, offsetX: point.x - item.x - width / 2, offsetY: point.y - item.y - height / 2 };
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointermove', (event) => {
  if (!dragState) return;
  const point = pointerPosition(event);
  const width = dragState.item.width * dragState.item.scale;
  const height = dragState.item.height * dragState.item.scale;
  dragState.item.x = point.x - width / 2 - dragState.offsetX;
  dragState.item.y = point.y - height / 2 - dragState.offsetY;
  draw();
});
canvas.addEventListener('pointerup', () => { dragState = null; });
canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  const item = items.find((entry) => entry.id === selectedId);
  if (!item) return;
  item.scale = Math.max(.3, Math.min(1.8, item.scale + (event.deltaY > 0 ? -.05 : .05)));
  scaleRange.value = Math.round(item.scale * 100);
  scaleValue.textContent = `${scaleRange.value}%`;
  draw();
}, { passive: false });

assetList.addEventListener('click', (event) => {
  const removeId = event.target.dataset.remove;
  if (removeId) { removeItem(removeId); return; }
  const asset = event.target.closest('.asset-item');
  if (asset) selectItem(asset.dataset.id);
});
fileInput.addEventListener('change', (event) => { addFiles(event.target.files); event.target.value = ''; });
['dragenter', 'dragover'].forEach((type) => canvasStage.addEventListener(type, (event) => { event.preventDefault(); canvasStage.classList.add('dragging'); }));
['dragleave', 'drop'].forEach((type) => canvasStage.addEventListener(type, (event) => { event.preventDefault(); canvasStage.classList.remove('dragging'); }));
canvasStage.addEventListener('drop', (event) => addFiles(event.dataTransfer.files));

document.querySelector('#deleteButton').addEventListener('click', () => { if (selectedId) removeItem(selectedId); });
document.addEventListener('keydown', (event) => { if ((event.key === 'Delete' || event.key === 'Backspace') && selectedId && document.activeElement.tagName !== 'INPUT') removeItem(selectedId); });
function removeItem(id) { items = items.filter((item) => item.id !== id); selectItem(items.at(-1)?.id || null); projectStatus.textContent = items.length ? `${items.length} фото в проекте` : 'Новый проект'; }

scaleRange.addEventListener('input', () => { const item = items.find((entry) => entry.id === selectedId); if (!item) return; item.scale = Number(scaleRange.value) / 100; scaleValue.textContent = `${scaleRange.value}%`; draw(); });
rotationRange.addEventListener('input', () => { const item = items.find((entry) => entry.id === selectedId); if (!item) return; item.rotation = Number(rotationRange.value); rotationValue.textContent = `${item.rotation}°`; draw(); });
gapRange.addEventListener('input', () => { gap = Number(gapRange.value); document.querySelector('#gapValue').textContent = `${gap} px`; });
radiusRange.addEventListener('input', () => { cornerRadius = Number(radiusRange.value); document.querySelector('#radiusValue').textContent = `${cornerRadius} px`; draw(); });

document.querySelectorAll('.swatch').forEach((swatch) => swatch.addEventListener('click', () => setBackground(swatch.dataset.color, swatch)));
document.querySelector('#customColor').addEventListener('input', (event) => setBackground(event.target.value));
function setBackground(color, source) { background = color; document.querySelector('#backgroundValue').textContent = color.toUpperCase(); document.querySelectorAll('.swatch').forEach((swatch) => swatch.classList.toggle('active', swatch === source)); draw(); }

document.querySelectorAll('.size-button').forEach((button) => button.addEventListener('click', () => { canvasRatio = button.dataset.size; document.querySelectorAll('.size-button').forEach((entry) => entry.classList.toggle('active', entry === button)); canvasWrap.className = `canvas-wrap ${canvasRatio === 'square' ? '' : canvasRatio}`; resizeCanvas(); }));
document.querySelector('#zoomIn').addEventListener('click', () => setZoom(zoom + .1));
document.querySelector('#zoomOut').addEventListener('click', () => setZoom(zoom - .1));
document.querySelector('#fitCanvas').addEventListener('click', () => setZoom(1));
function setZoom(value) { zoom = Math.max(.6, Math.min(1.4, value)); canvasWrap.style.transform = `scale(${zoom})`; document.querySelector('#zoomLabel').textContent = `${Math.round(zoom * 100)}%`; }

document.querySelector('#clearAllButton').addEventListener('click', () => { if (!items.length || confirm('Очистить все изображения?')) { items = []; selectItem(null); projectStatus.textContent = 'Новый проект'; } });
document.querySelector('#exportButton').addEventListener('click', () => { const link = document.createElement('a'); link.download = 'mozaika-collage.png'; link.href = canvas.toDataURL('image/png'); link.click(); });
resizeCanvas();
