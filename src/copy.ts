import type { Lang } from './geometry'

const words = {
  images: ['Image pair', '图像组合', 'Par de imagens'],
  gallery: ['Presets', '预设图库', 'Galeria'],
  left: ['Left view', '左侧视图', 'Esquerda'],
  right: ['Right view', '右侧视图', 'Direita'],
  swap: ['Swap images', '交换左右图', 'Trocar imagens'],
  replace: ['Replace', '更换图片', 'Substituir'],
  crop: ['Edit image', '编辑图片', 'Editar imagem'],
  scale: ['Zoom', '缩放', 'Zoom'],
  flip: ['Flip horizontally', '水平翻转', 'Espelhar'],
  rotate: ['Rotate 90°', '旋转 90°', 'Girar 90°'],
  move: ['Drag to reframe the image.', '拖动图片调整构图。', 'Arraste para reposicionar.'],
  home: ['Reset', '重置', 'Redefinir'],
  undo: ['Undo', '撤销', 'Desfazer'],
  redo: ['Redo', '重做', 'Refazer'],
  dimensions: ['Fold settings', '折纸设置', 'Dobradura'],
  width: ['Width', '成品宽度', 'Largura'],
  height: ['Height', '成品高度', 'Altura'],
  folds: ['Pleats', '折峰数', 'Pregas'],
  distance: ['Viewing distance', '垂直观看距离', 'Distância frontal'],
  angle: ['Viewing angle', '单侧观看角度', 'Ângulo de visão'],
  paper: ['Print setup', '打印设置', 'Impressão'],
  guides: ['Print fold lines', '在图上打印折线', 'Imprimir linhas de dobra'],
  paperSize: ['Paper size', '纸张尺寸', 'Papel'],
  pages: ['sheets', '张纸', 'folhas'],
  page: ['sheet', '张纸', 'folha'],
  auto: ['Saved on this device', '已保存在此设备', 'Salvo neste aparelho'],
  saving: ['Saving locally…', '正在保存…', 'Salvando…'],
  storage: [
    'Local save unavailable. Save a project file.',
    '本地保存不可用，请下载项目文件。',
    'Sem salvamento local. Baixe o projeto.',
  ],
  file: ['Project', '项目', 'Projeto'],
  rename: ['Rename', '重命名', 'Renomear'],
  open: ['Open project', '打开项目', 'Abrir projeto'],
  save: ['Save project file', '保存项目文件', 'Salvar projeto'],
  new: ['New project', '新建项目', 'Novo projeto'],
  name: ['Project name', '项目名称', 'Nome do projeto'],
  close: ['Close', '关闭', 'Fechar'],
  done: ['Apply', '应用', 'Aplicar'],
  cancel: ['Cancel', '取消', 'Cancelar'],
  fresh: [
    'Start with the original artwork and settings? Your current draft will be replaced.',
    '使用初始图稿和设置重新开始？当前草稿将被替换。',
    'Voltar às imagens e aos valores iniciais? O rascunho atual será substituído.',
  ],
  preview: ['3D preview', '3D 预览', 'Prévia 3D'],
  layout: ['Print layout', '打印排版', 'Páginas'],
  zoomIn: ['Zoom in', '放大', 'Aumentar'],
  zoomOut: ['Zoom out', '缩小', 'Diminuir'],
  resetView: ['Reset view', '复位视图', 'Restaurar vista'],
  expand: ['Focus mode', '专注模式', 'Modo foco'],
  shrink: ['Exit focus mode', '退出专注模式', 'Sair do modo foco'],
  play: ['Play', '播放', 'Reproduzir'],
  pause: ['Pause', '暂停', 'Pausar'],
  look: ['Viewpoint', '观察角度', 'Ponto de vista'],
  center: ['Front view', '正视图', 'De frente'],
  drag: ['Drag to rotate', '拖动旋转', 'Arraste para girar'],
  prev: ['Previous sheet', '上一页', 'Folha anterior'],
  next: ['Next sheet', '下一页', 'Folha seguinte'],
  export: ['Export', '导出', 'Exportar'],
  pdf: ['Print PDF', '打印 PDF', 'PDF para impressão'],
  png: ['Flat artwork', '平面图稿', 'Arte plana'],
  html: ['Interactive card', '互动卡片', 'Cartão interativo'],
  art: [
    'Full-resolution PNG without guides',
    '不含辅助线的原尺寸 PNG 图稿',
    'PNG em alta resolução sem guias',
  ],
  interactive: [
    'Drag to rotate in any modern browser. Contains the cropped artwork.',
    '可在现代浏览器中离线拖动查看。包含裁剪后的图像。',
    'Gire no navegador, mesmo offline. Inclui as imagens recortadas.',
  ],
  info: [
    'Actual size · Fold marks & alignment strip',
    '实际尺寸 · 含折痕标记和定位尺',
    'Tamanho real · Marcas e guia de alinhamento',
  ],
  low: [
    'Low resolution after cropping. Reduce zoom or use a larger image.',
    '裁剪后清晰度较低，请减小缩放比例或换用更大图片。',
    'Baixa resolução. Reduza o zoom ou use uma imagem maior.',
  ],
  savingFile: ['Preparing file…', '文件生成中…', 'Preparando arquivo…'],
  kit: ['How to fold', '折叠指南', 'Como dobrar'],
  lang: ['Language', '语言', 'Idioma'],
  help: ['Make a two-view print', '制作双视折纸画', 'Crie uma imagem dupla'],
  intro: [
    'Fold one sheet into a picture that changes as you walk by. Each pleat is tuned to your two viewing positions.',
    '同一张纸，从左右两边看是两幅画。每个折面都会根据你的两个观察位置单独计算。',
    'Dobre o papel para revelar uma imagem diferente de cada lado. Cada prega é calculada para suas posições de observação.',
  ],
  first: ['Choose two images', '选好两张图', 'Escolha duas imagens'],
  firstText: [
    'Click a picture to crop it or replace it with a JPEG, PNG or WebP. Drop two photos on the preview to replace both. A appears on the left and B on the right. Width and height are for the folded piece.',
    '点缩略图可裁剪或更换 JPEG、PNG、WebP 图片。把两张照片拖入预览区可同时替换。A 从左侧看，B 从右侧看。宽高指折好后的尺寸。',
    'Toque na imagem para recortar ou substituir por JPEG, PNG ou WebP. Arraste duas fotos para a prévia para trocar ambas. A aparece à esquerda e B à direita. As dimensões são da peça dobrada.',
  ],
  second: ['Print at 100%', '按 100% 比例打印', 'Imprima a 100%'],
  secondText: [
    'Export the PDF. Print single-sided at actual size, with scaling disabled. Check the 50 mm bar with a ruler. Score between matching marks before trimming. Join any panels in order, edge to edge, with tape on the back.',
    '导出 PDF，单面打印，选择实际大小，关闭缩放。用尺核对 50 mm 标尺。沿上下对应标记压痕后再裁切。若有多张画面，按顺序对齐边缘，在背面用胶带拼接。',
    'Exporte o PDF e imprima só na frente em tamanho real, sem redimensionar. Confira a barra de 50 mm. Vinque entre as marcas antes de cortar. Una as bordas das partes em ordem com fita no verso.',
  ],
  third: ['Match the zigzag', '沿定位尺折叠', 'Siga o zigue-zague'],
  thirdText: [
    'With the print facing you, fold red mountains forward and blue valleys back. Every join is a valley. Stand the bottom edge along the printed alignment strip. Pleat widths vary by design.',
    '画面朝自己，红色山折朝前凸，蓝色谷折往后凹。拼接处均为谷折。将底边对齐定位尺上的锯齿线立好。折面宽度会因透视校正而不同。',
    'Com a imagem voltada para você, dobre o vermelho para a frente e o azul para trás. As emendas são vales. Apoie a base no zigue-zague do guia. As larguras variam de propósito.',
  ],
  fourth: ['Find the sweet spots', '找到观看位置', 'Encontre as posições'],
  fourthText: [
    'At the height of the center, move {d} mm straight back, then {x} mm left or right. Close one eye for the cleanest image. The preview models an ideal fold. Paper thickness and small creasing errors can let the other image show.',
    '眼睛与画心同高，从画心垂直后退 {d} mm，再向左或右平移 {x} mm。单眼看效果最佳。预览模拟理想折面，实物可能因纸厚和折痕偏差出现串图。',
    'Na altura do centro, recue {d} mm e desloque-se {x} mm para a esquerda ou a direita. Feche um olho para ver melhor. A prévia simula dobras ideais. A espessura do papel e os vincos podem deixar a outra imagem aparecer.',
  ],
  privacy: [
    'Photos stay in your browser. One draft is saved locally. Save a project file to keep your work, including both images.',
    '照片仅在本浏览器处理。自动保存一份本地草稿，下载项目文件可保留作品和两张图片。',
    'As fotos ficam no navegador. Um rascunho é salvo localmente. Baixe o projeto para guardar as duas imagens.',
  ],
  alpine: ['Alpine Echo', '山间回响', 'Eco alpino'],
  reef: ['Ocean Current', '海洋潮汐', 'Maré viva'],
  dune: ['Desert Light', '沙漠之光', 'Luz do deserto'],
  imageType: [
    'Choose a still JPEG, PNG or WebP image.',
    '请选择静态 JPEG、PNG 或 WebP 图片。',
    'Use uma imagem estática JPEG, PNG ou WebP.',
  ],
  imageSize: [
    'Use a smaller image (max 24 MiB, 50 MP and 16,384 px per edge).',
    '请使用更小的图片，最大 24 MiB、5000 万像素、单边 16384 像素。',
    'Use uma imagem menor (máx. 24 MiB, 50 MP e 16.384 px por lado).',
  ],
  project: [
    'Cannot open this file. Choose a valid .foldscape project.',
    '无法打开此文件，请选择有效的 .foldscape 项目。',
    'Escolha um projeto .foldscape válido.',
  ],
  fail: [
    'Could not finish. Try again or reduce the image size.',
    '操作未完成，请重试或减小图片尺寸。',
    'Não foi possível concluir. Tente de novo ou diminua a imagem.',
  ],
  drop: ['Drop one or two images', '放入一张或两张图片', 'Solte uma ou duas imagens'],
  loading: ['Loading…', '载入中…', 'Carregando…'],
  flat: ['Unfolded', '展开尺寸', 'Planificada'],
  current: ['Current view', '当前视图', 'Vista atual'],
  snapshot: [
    'High-resolution PNG of the 3D preview',
    '3D 预览高清 PNG 快照',
    'PNG da prévia 3D em alta resolução',
  ],
  restore: ['Reset fold settings', '重置折纸设置', 'Redefinir dobradura'],
  quality: ['Print resolution', '打印分辨率', 'Resolução'],
  position: [
    '{d} mm back · {x} mm to the {side}',
    '垂直后退 {d} mm · 向{side}平移 {x} mm',
    'Recue {d} mm · {x} mm à {side}',
  ],
  toLeft: ['left', '左', 'esquerda'],
  toRight: ['right', '右', 'direita'],
  measure: ['View positions', '观看位置', 'Posições de visão'],
  meters: [
    'Distance from the backing, then sideways from the center.',
    '从画心沿垂线后退，再向一侧平移。',
    'Recue a partir do centro e depois vá para o lado.',
  ],
  crease: ['One pleat contains two faces.', '每个折峰由两个面组成。', 'Cada prega tem duas faces.'],
  snap: [
    'Click A or B for a calibrated view',
    '点击 A 或 B 查看校准视角',
    'Clique em A ou B para ver a vista calibrada',
  ],
} as const
export type Key = keyof typeof words
export type Text = (key: Key) => string
export function translate(lang: Lang): Text {
  const i = lang === 'zh' ? 1 : lang === 'pt' ? 2 : 0
  return (key) => words[key][i]
}
export function language(): Lang {
  try {
    const saved = localStorage.getItem('language')
    if (saved === 'en' || saved === 'zh' || saved === 'pt') return saved
  } catch {
    /* 浏览器不允许持久化时，使用系统语言 */
  }
  return navigator.language.startsWith('zh') ? 'zh' : navigator.language.startsWith('pt') ? 'pt' : 'en'
}
