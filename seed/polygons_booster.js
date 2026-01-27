// polygons_booster.js
// Poligonų ir papildomų klausimų booster'is
// Struktūra: { [continentKey]: Array<{ category, title, geometry }> }

export default {
  africa: [
    // Pavyzdžiai - galite pridėti daugiau
    {
      category: 'rivers-lakes',
      title: 'Kur yra Kongo baseinas?',
      geometry: {
        kind: 'polygon',
        coordinates: [
          [5, 12],
          [3, 18],
          [-3, 23],
          [-7, 21],
          [-5, 14],
          [1, 13],
          [5, 12]
        ]
      }
    },
    {
      category: 'mountains',
      title: 'Kur yra Saharos dykuma?',
      geometry: {
        kind: 'polygon',
        coordinates: [
          [30, -10],
          [35, -5],
          [25, 5],
          [15, 10],
          [10, 5],
          [5, -5],
          [10, -15],
          [20, -20],
          [30, -10]
        ]
      }
    }
  ],
  'south-america': [
    // Pavyzdžiai - galite pridėti daugiau
    {
      category: 'rivers-lakes',
      title: 'Kur yra Amazonės baseinas?',
      geometry: {
        kind: 'polygon',
        coordinates: [
          [-5, -80],
          [-10, -70],
          [-15, -65],
          [-10, -55],
          [-5, -50],
          [0, -55],
          [5, -60],
          [0, -70],
          [-5, -80]
        ]
      }
    }
  ]
};
