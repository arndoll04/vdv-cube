/* Данные сайта VDV: комнаты для куба, слои стены, комнаты и материалы для блока «Выберите отделку».
   06.12.2026: бумажная комната, кубики и идеи убраны (старая версия – art-do-otdelki.js). */
(function () {
  // образцы материалов: фото Дианы (raw/foto-diany-2026-12-06), обрезаны в assets/mat-*.webp
  var MAT = {
    moldingi: { n: "Молдинги под покраску", img: "mat-moldingi", work: "walls", text: "Рамки на стене под покраску: стена выглядит дороже без сложной отделки." },
    paint: { n: "Покраска", work: "walls", text: "Стекловолокно, шпаклёвка, шлифовка, грунт и краска нужного цвета." },
    oboi: { n: "Обои", img: "mat-oboi", work: "walls", text: "Стена готовится так же, как под покраску, потом клеим обои." },
    shtukaturka: { n: "Декоративная штукатурка", img: "mat-shtukaturka", work: "decor", text: "Фактурная стена с мягким переливом, без швов и стыков." },
    elochka: { n: "Ламинат «ёлочка»", img: "mat-elochka", work: "floor", text: "Укладка ёлочкой и плинтусы." },
    laminat: { n: "Ламинат", img: "mat-laminat", work: "floor", text: "Укладка ламината и плинтусы." },
    keramogranit: { n: "Керамогранит", img: "mat-keramogranit", work: "tile", text: "Крупная плитка на пол: для коридора, кухни и ванной." },
    plitka: { n: "Плитка под мрамор", img: "mat-plitka", work: "tile", text: "Демонтаж старой плитки, гидроизоляция и укладка новой." },
    santehnika: { n: "Сантехника", img: "mat-santehnika", work: "plumb", text: "Установка душевой системы, ванны, раковины, унитаза и биде." }
  };
  var KIND = {
    walls: { n: "Стены", opts: ["moldingi", "paint", "oboi", "shtukaturka"] },
    floor: { n: "Пол", opts: ["elochka", "laminat", "keramogranit"] },
    tile: { n: "Плитка", opts: ["plitka", "keramogranit"] },
    plumb: { n: "Сантехника", opts: ["santehnika"] }
  };
  // точки: x, y – в процентах кадра; mat – что стоит на фото; paint – цвет стены на фото
  var FINISH = [
    { id: "living", n: "Гостиная", img: "otd-gostinaya", w: 1536, alt: "Светлая гостиная с молдингами на стенах и паркетом ёлочкой", paint: "#d8cfc4",
      dots: [{ k: "walls", x: 33, y: 30, mat: "moldingi" }, { k: "floor", x: 55, y: 93, mat: "elochka" }] },
    { id: "bath", n: "Ванная", img: "otd-vannaya", w: 1536, alt: "Ванная с плиткой под мрамор и чёрной душевой системой", paint: "#ece8e3",
      dots: [{ k: "tile", x: 21, y: 30, mat: "plitka" }, { k: "plumb", x: 47, y: 30, mat: "santehnika" }, { k: "floor", x: 70, y: 90, mat: "keramogranit" }] },
    { id: "bedroom", n: "Спальня", img: "otd-spalnya", w: 1280, alt: "Спальня с тёмно-синей стеной в молдингах", paint: "#33475b",
      dots: [{ k: "walls", x: 40, y: 15, mat: "paint" }, { k: "floor", x: 11, y: 93, mat: "laminat" }] },
    { id: "kids", n: "Детская", img: "otd-detskaya", w: 1280, alt: "Детская с оливковыми стенами и встроенными шкафами", paint: "#a4ad8b",
      dots: [{ k: "walls", x: 60, y: 22, mat: "paint" }, { k: "floor", x: 12, y: 92, mat: "laminat" }] },
    { id: "kitchen", n: "Кухня", img: "otd-kuhnya", w: 554, alt: "Кухня со светлыми фасадами и плиткой на полу", paint: "#c9c7a6",
      dots: [{ k: "tile", x: 45, y: 22, mat: "plitka" }, { k: "floor", x: 50, y: 86, mat: "keramogranit" }] },
    { id: "hall", n: "Коридор", img: "otd-koridor", w: 1086, alt: "Светлый коридор с керамогранитом под мрамор", paint: "#e6e1db",
      dots: [{ k: "floor", x: 55, y: 72, mat: "keramogranit" }, { k: "walls", x: 93, y: 35, mat: "paint" }] }
  ];
  // слои стены снизу вверх; fin – отделка последнего слоя
  var LAYERS = [
    { n: "Старая стена", text: "Так стена выглядит до ремонта: старое покрытие, трещины и перепады." },
    { n: "Стекловолокно", text: "Армирует стену, чтобы потом не пошли трещины." },
    { n: "Шпаклёвка", text: "Закрывает сетку и неровности." },
    { n: "Шлифовка", text: "Снимаем всё лишнее, поверхность становится гладкой." },
    { n: "Грунтовка", text: "Чтобы краска, обои или штукатурка держались." },
    { n: "Отделка", text: "Последний слой – то, что вы увидите каждый день." }
  ];
  var FINS = [
    { id: "paint", n: "Краска", color: "#a6808c", work: "walls" },
    { id: "oboi", n: "Обои", img: "mat-oboi", work: "walls" },
    { id: "shtukaturka", n: "Штукатурка", img: "mat-shtukaturka", work: "decor" },
    { id: "plitka", n: "Плитка", img: "mat-plitka", work: "tile", note: "Под плитку в ванной добавляем гидроизоляцию." }
  ];

  window.VDV = {
    MAT: MAT, KIND: KIND, FINISH: FINISH, LAYERS: LAYERS, FINS: FINS,
    ROOMS: {
      living: { n: "Гостиная", c: "#d6cfcb", after: "foto-komnata-posle", before: "foto-komnata-do", side: "tex-herringbone", w: 1280,
        works: ["Подготовка и покраска стен", "Обои или декоративная штукатурка", "Ламинат и плинтусы"], pick: ["walls", "floor"] },
      bath: { n: "Ванная", c: "#d6cfcb", after: "foto-vannaya-posle", before: "foto-vannaya-do", side: "tex-tile-green-calm", w: 1280,
        works: ["Демонтаж старой плитки", "Гидроизоляция", "Плитка на стенах и полу", "Установка сантехники"], pick: ["tile", "plumb"] },
      hall: { n: "Коридор", c: "#d6cfcb", after: "foto-koridor-posle", before: "foto-koridor-do", side: "tex-plank", w: 1280,
        works: ["Подготовка стен", "Обои, покраска или декоративная штукатурка", "Ламинат и плинтусы"], pick: ["walls", "floor"] },
      kitchen: { n: "Кухня", c: "#d6cfcb", after: "kitchen-posle-d", before: "kitchen-do-d", side: "tex-terrazzo-light-calm", w: 1727,
        works: ["Плитка на стенах и полу", "Подготовка и покраска стен"], pick: ["tile", "walls"] },
      bedroom: { n: "Спальня", c: "#d6cfcb", after: "bedroom-posle-d", before: "bedroom-do-d", side: "tex-plaster-calm", w: 1536,
        works: ["Декоративная штукатурка или обои", "Подготовка и покраска стен", "Ламинат и плинтусы"], pick: ["decor", "walls", "floor"] },
      kids: { n: "Детская", c: "#d6cfcb", after: "kids-posle-d", before: "kids-do-d", side: "tex-wallpaper-calm", w: 1536,
        works: ["Подготовка и покраска стен", "Обои", "Ламинат и плинтусы"], pick: ["walls", "floor"] },
      office: { n: "Кабинет", c: "#d6cfcb", after: "foto-kabinet", before: "kabinet-do-d", side: "tex-herringbone", w: 1280,
        works: ["Декоративная штукатурка", "Подготовка и покраска стен", "Ламинат и плинтусы"], pick: ["decor", "walls", "floor"] }
    },
    ROOM_ORDER: ["living", "bath", "hall", "kitchen", "bedroom", "kids", "office"],
    EXTRA: {},
    WORKS: [
      ["tile", "Плитка", "Демонтаж, гидроизоляция, укладка, душевой поддон, углы под 45°"],
      ["walls", "Стены", "Стекловолокно, шлифовка, шпаклёвка, грунтовка, покраска, обои"],
      ["decor", "Декоративная штукатурка", "Отделка стен"],
      ["floor", "Полы", "Ламинат и плинтусы"],
      ["plumb", "Сантехника", "Установка душевой кабины, ванны, раковины, унитаза и биде"],
      ["ceil", "Потолки", "«Армстронг» для офисов"]
    ],
    // фон блока и три цвета для стеклянной фигуры – из пыльно-сиреневой гаммы
    INFO: [
      { id: "flat", n: "Квартира", c: "#d6cfcb", place: "квартира", lead: "Вся квартира, одна комната или только ванная.", list: ["Стены и полы", "Плитка и гидроизоляция", "Установка сантехники"], rgb: [[.65, .5, .55], [.8, .72, .68], [.34, .32, .39]], shape: 0 },
      { id: "house", n: "Дом", c: "#ccb7ae", place: "дом", lead: "Внутренний ремонт дома целиком или по комнатам. Строительство домов не входит.", list: ["Стены и полы", "Ванные комнаты", "Отдельные работы"], rgb: [[.44, .4, .47], [.84, .81, .8], [.65, .5, .55]], shape: 1 },
      { id: "biz", n: "Офис", c: "#cbc2c8", place: "офис", lead: "Внутренняя отделка офиса.", list: ["Потолки «Армстронг»", "Подготовка и покраска стен", "Полы"], rgb: [[.34, .32, .39], [.65, .5, .55], [.8, .72, .68]], shape: 2 }
    ]
  };
})();
