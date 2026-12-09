// Static data: regions and branches (taken from the app UI).
// lat/lng are used to find the nearest branch to the user.

const regions = [
  { id: 'greater-cairo', nameAr: 'القاهرة الكبرى', nameEn: 'Greater Cairo' },
  { id: 'alexandria', nameAr: 'الإسكندرية', nameEn: 'Alexandria' },
  { id: 'giza', nameAr: 'الجيزة', nameEn: 'Giza' },
  { id: 'delta-canal', nameAr: 'الدلتا والقناة', nameEn: 'Delta & Canal' },
  { id: 'upper-egypt', nameAr: 'الصعيد', nameEn: 'Upper Egypt' },
];

const branches = [
  // Greater Cairo
  {
    id: 1,
    regionId: 'greater-cairo',
    nameAr: 'فرع القاهرة الرئيسي',
    nameEn: 'Cairo Main Branch',
    areaAr: 'وسط البلد',
    addressAr: '24 شارع شريف، وسط البلد، القاهرة',
    lat: 30.0478,
    lng: 31.2421,
    isMain: true,
  },
  {
    id: 2,
    regionId: 'greater-cairo',
    nameAr: 'فرع كورنيش النيل',
    nameEn: 'Nile Corniche Branch',
    areaAr: 'المعادي',
    addressAr: 'برج النيل، كورنيش المعادي، القاهرة',
    lat: 29.9602,
    lng: 31.2569,
  },
  {
    id: 3,
    regionId: 'greater-cairo',
    nameAr: 'فرع مدينة نصر',
    nameEn: 'Nasr City Branch',
    areaAr: 'مدينة نصر',
    addressAr: 'شارع عباس العقاد، مدينة نصر، القاهرة',
    lat: 30.0626,
    lng: 31.3394,
  },
  {
    id: 4,
    regionId: 'greater-cairo',
    nameAr: 'فرع مصر الجديدة',
    nameEn: 'Heliopolis Branch',
    areaAr: 'مصر الجديدة',
    addressAr: 'شارع الميرغني، مصر الجديدة، القاهرة',
    lat: 30.0891,
    lng: 31.3297,
  },
  {
    id: 5,
    regionId: 'greater-cairo',
    nameAr: 'فرع التجمع الخامس',
    nameEn: 'Fifth Settlement Branch',
    areaAr: 'التجمع الخامس',
    addressAr: 'شارع التسعين الجنوبي، التجمع الخامس، القاهرة الجديدة',
    lat: 30.0074,
    lng: 31.4913,
  },

  // Alexandria
  {
    id: 6,
    regionId: 'alexandria',
    nameAr: 'فرع الإسكندرية الرئيسي',
    nameEn: 'Alexandria Main Branch',
    areaAr: 'المنشية',
    addressAr: 'ميدان المنشية، الإسكندرية',
    lat: 31.1975,
    lng: 29.8925,
  },
  {
    id: 7,
    regionId: 'alexandria',
    nameAr: 'فرع سموحة',
    nameEn: 'Smouha Branch',
    areaAr: 'سموحة',
    addressAr: 'شارع فوزي معاذ، سموحة، الإسكندرية',
    lat: 31.2156,
    lng: 29.9553,
  },

  // Giza
  {
    id: 8,
    regionId: 'giza',
    nameAr: 'فرع الدقي',
    nameEn: 'Dokki Branch',
    areaAr: 'الدقي',
    addressAr: 'شارع التحرير، الدقي، الجيزة',
    lat: 30.0385,
    lng: 31.2123,
  },
  {
    id: 9,
    regionId: 'giza',
    nameAr: 'فرع الشيخ زايد',
    nameEn: 'Sheikh Zayed Branch',
    areaAr: 'الشيخ زايد',
    addressAr: 'المحور المركزي، الشيخ زايد، الجيزة',
    lat: 30.0444,
    lng: 30.9763,
  },

  // Delta & Canal
  {
    id: 10,
    regionId: 'delta-canal',
    nameAr: 'فرع المنصورة',
    nameEn: 'Mansoura Branch',
    areaAr: 'المنصورة',
    addressAr: 'شارع الجمهورية، المنصورة، الدقهلية',
    lat: 31.0409,
    lng: 31.3785,
  },
  {
    id: 11,
    regionId: 'delta-canal',
    nameAr: 'فرع الإسماعيلية',
    nameEn: 'Ismailia Branch',
    areaAr: 'الإسماعيلية',
    addressAr: 'شارع محمد علي، الإسماعيلية',
    lat: 30.5965,
    lng: 32.2715,
  },

  // Upper Egypt
  {
    id: 12,
    regionId: 'upper-egypt',
    nameAr: 'فرع أسيوط',
    nameEn: 'Assiut Branch',
    areaAr: 'أسيوط',
    addressAr: 'شارع الجمهورية، أسيوط',
    lat: 27.1783,
    lng: 31.1859,
  },
  {
    id: 13,
    regionId: 'upper-egypt',
    nameAr: 'فرع الأقصر',
    nameEn: 'Luxor Branch',
    areaAr: 'الأقصر',
    addressAr: 'كورنيش النيل، الأقصر',
    lat: 25.6872,
    lng: 32.6396,
  },
];

module.exports = { regions, branches };
