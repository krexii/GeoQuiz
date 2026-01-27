// seed/generate_high_quality.js
// Kokybiškas klausimų generatorius su gerai žinomais geografiniais objektais
// Generuoja 1000 klausimų: 500 Afrikos + 500 Pietų Amerikos

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import booster from './polygons_booster.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUT_DIR = path.join(__dirname, '..', 'data');
const OUT_FILE = path.join(OUT_DIR, 'questions_1000.json');

// ===== Statiniai duomenys su tiksliais koordinatėmis =====

const AFRICA_DATA = {
  mountains: [
    { title: 'Pažymėk Kilimandžaro kalną', lat: -3.076, lng: 37.353, radiusKm: 80 },
    { title: 'Kur yra Atlaso kalnynas?', lat: 31.0, lng: -6.0, radiusKm: 220 },
    { title: 'Kur yra Drakensberg kalnynas?', lat: -29.5, lng: 29.3, radiusKm: 200 },
    { title: 'Kur yra Ruwenzori kalnynas?', lat: 0.4, lng: 29.9, radiusKm: 150 },
    { title: 'Kur yra Simien kalnynas?', lat: 13.2, lng: 38.3, radiusKm: 120 },
    { title: 'Kur yra Tibesti kalnynas?', lat: 20.8, lng: 18.0, radiusKm: 250 },
    { title: 'Kur yra Ahaggar kalnynas?', lat: 23.3, lng: 5.5, radiusKm: 280 },
    { title: 'Kur yra Virunga kalnynas?', lat: -1.5, lng: 29.4, radiusKm: 100 },
    { title: 'Kur yra Bale kalnynas?', lat: 6.8, lng: 39.8, radiusKm: 130 },
    { title: 'Kur yra Rwenzori kalnynas?', lat: 0.4, lng: 29.9, radiusKm: 150 },
  ],
  'rivers-lakes': [
    { title: 'Kur yra Viktorijos ežeras?', lat: -1.0, lng: 33.0, radiusKm: 150 },
    { title: 'Kur teka Nilas (centras)?', lat: 15.6, lng: 32.5, radiusKm: 250 },
    { title: 'Kur teka Kongo upė (centras)?', lat: -0.5, lng: 18.0, radiusKm: 300 },
    { title: 'Kur yra Tanganikos ežeras?', lat: -6.0, lng: 29.5, radiusKm: 180 },
    { title: 'Kur yra Nairobio ežeras?', lat: -1.3, lng: 36.8, radiusKm: 100 },
    { title: 'Kur teka Nigerio upė (centras)?', lat: 10.0, lng: 6.0, radiusKm: 250 },
    { title: 'Kur yra Čado ežeras?', lat: 13.0, lng: 14.0, radiusKm: 200 },
    { title: 'Kur teka Zambezės upė (centras)?', lat: -15.6, lng: 23.0, radiusKm: 280 },
    { title: 'Kur yra Malavio ežeras?', lat: -12.0, lng: 34.5, radiusKm: 160 },
    { title: 'Kur yra Turkana ežeras?', lat: 3.5, lng: 36.0, radiusKm: 140 },
  ],
  'oceans-seas': [
    { title: 'Kur yra Gvinėjos įlanka?', lat: 0.5, lng: 4.5, radiusKm: 220 },
    { title: 'Kur yra Mozambiko sąsiauris?', lat: -18.0, lng: 40.0, radiusKm: 300 },
    { title: 'Kur yra Raudonoji jūra?', lat: 20.0, lng: 38.0, radiusKm: 350 },
    { title: 'Kur yra Adeno įlanka?', lat: 12.0, lng: 45.0, radiusKm: 250 },
    { title: 'Kur yra Biafra įlanka?', lat: 4.0, lng: 7.0, radiusKm: 200 },
    { title: 'Kur yra Suez kanalas?', lat: 30.5, lng: 32.3, radiusKm: 180 },
    { title: 'Kur yra Bab el Mandeb sąsiauris?', lat: 12.5, lng: 43.0, radiusKm: 160 },
    { title: 'Kur yra Agulhas kyšulys?', lat: -34.8, lng: 20.0, radiusKm: 140 },
    { title: 'Kur yra Gvinėjos baseinas?', lat: 0.0, lng: 0.0, radiusKm: 300 },
    { title: 'Kur yra Somalio pusiasalis (rytinis krantas)?', lat: 5.0, lng: 48.0, radiusKm: 320 },
  ],
  'islands-peninsulas': [
    { title: 'Kur yra Madagaskaras?', lat: -19.0, lng: 46.7, radiusKm: 180 },
    { title: 'Kur yra Zanzibaras?', lat: -6.0, lng: 39.2, radiusKm: 120 },
    { title: 'Kur yra Komorų salos?', lat: -11.9, lng: 43.4, radiusKm: 150 },
    { title: 'Kur yra Seišelių salos?', lat: -4.6, lng: 55.5, radiusKm: 140 },
    { title: 'Kur yra Mauricijus?', lat: -20.3, lng: 57.6, radiusKm: 100 },
    { title: 'Kur yra Reunionas?', lat: -21.1, lng: 55.5, radiusKm: 110 },
    { title: 'Kur yra Kanarų salos?', lat: 28.0, lng: -16.0, radiusKm: 200 },
    { title: 'Kur yra Madeira?', lat: 32.7, lng: -16.9, radiusKm: 120 },
    { title: 'Kur yra Kapo Verdes salos?', lat: 15.1, lng: -23.6, radiusKm: 180 },
    { title: 'Kur yra Sokotra sala?', lat: 12.5, lng: 54.0, radiusKm: 130 },
  ],
  'countries-capitals': [
    // Afrika - šalių sostinės
    { title: 'Kas yra Egipto sostinė?', correctAnswer: 'Kairas', lat: 30.0, lng: 31.2 },
    { title: 'Kas yra Pietų Afrikos sostinė?', correctAnswer: 'Pretorija', lat: -25.7, lng: 28.2 },
    { title: 'Kas yra Kenijos sostinė?', correctAnswer: 'Nairobis', lat: -1.3, lng: 36.8 },
    { title: 'Kas yra Nigerijos sostinė?', correctAnswer: 'Abudža', lat: 9.1, lng: 7.5 },
    { title: 'Kas yra Maroko sostinė?', correctAnswer: 'Rabatas', lat: 34.0, lng: -6.8 },
    { title: 'Kas yra Alžyro sostinė?', correctAnswer: 'Alžyras', lat: 36.8, lng: 3.0 },
    { title: 'Kas yra Tanzanijos sostinė?', correctAnswer: 'Dodoma', lat: -6.2, lng: 35.7 },
    { title: 'Kas yra Etiopijos sostinė?', correctAnswer: 'Adis Abeba', lat: 9.0, lng: 38.7 },
    { title: 'Kas yra Ganos sostinė?', correctAnswer: 'Akra', lat: 5.6, lng: -0.2 },
    { title: 'Kas yra Ugandos sostinė?', correctAnswer: 'Kampala', lat: 0.3, lng: 32.6 },
    { title: 'Kas yra Sudano sostinė?', correctAnswer: 'Kartumas', lat: 15.5, lng: 32.5 },
    { title: 'Kas yra Mozambiko sostinė?', correctAnswer: 'Maputas', lat: -25.9, lng: 32.6 },
    { title: 'Kas yra Angolos sostinė?', correctAnswer: 'Luanda', lat: -8.8, lng: 13.2 },
    { title: 'Kas yra Malio sostinė?', correctAnswer: 'Bamakas', lat: 12.6, lng: -8.0 },
    { title: 'Kas yra Burkina Faso sostinė?', correctAnswer: 'Uagadugu', lat: 12.4, lng: -1.5 },
    { title: 'Kas yra Malavio sostinė?', correctAnswer: 'Lilongvė', lat: -13.9, lng: 33.8 },
    { title: 'Kas yra Zambijos sostinė?', correctAnswer: 'Lusaka', lat: -15.4, lng: 28.3 },
    { title: 'Kas yra Zimbabvės sostinė?', correctAnswer: 'Hararė', lat: -17.8, lng: 31.0 },
    { title: 'Kas yra Senegalo sostinė?', correctAnswer: 'Dakaras', lat: 14.7, lng: -17.4 },
    { title: 'Kas yra Tuniso sostinė?', correctAnswer: 'Tunisas', lat: 36.8, lng: 10.2 },
    { title: 'Kas yra Libijos sostinė?', correctAnswer: 'Tripolis', lat: 32.9, lng: 13.2 },
    { title: 'Kas yra Kamerūno sostinė?', correctAnswer: 'Jaundė', lat: 3.9, lng: 11.5 },
    { title: 'Kas yra Kot d\'Ivuar sostinė?', correctAnswer: 'Jamousukras', lat: 6.8, lng: -5.3 },
    { title: 'Kas yra Madagaskaro sostinė?', correctAnswer: 'Antananaryvas', lat: -18.9, lng: 47.5 },
    { title: 'Kas yra Nigerio sostinė?', correctAnswer: 'Niamėjus', lat: 13.5, lng: 2.1 },
    { title: 'Kas yra Čado sostinė?', correctAnswer: 'N\'Džamena', lat: 12.1, lng: 15.1 },
    { title: 'Kas yra Gvinėjos sostinė?', correctAnswer: 'Konakris', lat: 9.5, lng: -13.7 },
    { title: 'Kas yra Ruandos sostinė?', correctAnswer: 'Kigalis', lat: -1.9, lng: 30.1 },
    { title: 'Kas yra Benino sostinė?', correctAnswer: 'Porto Novas', lat: 6.5, lng: 2.6 },
    { title: 'Kas yra Burundžio sostinė?', correctAnswer: 'Gitega', lat: -3.4, lng: 29.9 },
    { title: 'Kas yra Togo sostinė?', correctAnswer: 'Lomė', lat: 6.1, lng: 1.2 },
    { title: 'Kas yra Siera Leonės sostinė?', correctAnswer: 'Fritaunas', lat: 8.5, lng: -13.2 },
    { title: 'Kas yra Liberijos sostinė?', correctAnswer: 'Monrovija', lat: 6.3, lng: -10.8 },
    { title: 'Kas yra Mauritanijos sostinė?', correctAnswer: 'Nuakšotas', lat: 18.1, lng: -15.9 },
    { title: 'Kas yra Eritrėjos sostinė?', correctAnswer: 'Asmara', lat: 15.3, lng: 38.9 },
    { title: 'Kas yra Gambijos sostinė?', correctAnswer: 'Banjulis', lat: 13.5, lng: -16.6 },
    { title: 'Kas yra Gvinėjos Bissau sostinė?', correctAnswer: 'Bisau', lat: 11.9, lng: -15.6 },
    { title: 'Kas yra Džibutio sostinė?', correctAnswer: 'Džibutis', lat: 11.8, lng: 42.6 },
    { title: 'Kas yra Ekvadorinės Gvinėjos sostinė?', correctAnswer: 'Malabas', lat: 3.8, lng: 8.8 },
    { title: 'Kas yra Svazilando sostinė?', correctAnswer: 'Mbabane', lat: -26.3, lng: 31.1 },
    { title: 'Kas yra Lesoto sostinė?', correctAnswer: 'Maseru', lat: -29.3, lng: 27.5 },
    { title: 'Kas yra Gabono sostinė?', correctAnswer: 'Librevilis', lat: 0.4, lng: 9.5 },
    { title: 'Kas yra Kongo DR sostinė?', correctAnswer: 'Kinšasa', lat: -4.3, lng: 15.3 },
    { title: 'Kas yra Kongo sostinė?', correctAnswer: 'Brazavilis', lat: -4.3, lng: 15.3 },
    { title: 'Kas yra Centrinės Afrikos Respublikos sostinė?', correctAnswer: 'Bangis', lat: 4.4, lng: 18.6 },
    { title: 'Kas yra Pietų Sudano sostinė?', correctAnswer: 'Džuba', lat: 4.9, lng: 31.6 },
    { title: 'Kas yra Somalio sostinė?', correctAnswer: 'Mogadišas', lat: 2.0, lng: 45.3 },
    { title: 'Kas yra Kapo Verdes sostinė?', correctAnswer: 'Praja', lat: 14.9, lng: -23.5 },
    { title: 'Kas yra Komorų sostinė?', correctAnswer: 'Moronis', lat: -11.7, lng: 43.3 },
    { title: 'Kas yra Mauricijaus sostinė?', correctAnswer: 'Port Luisas', lat: -20.2, lng: 57.5 },
    { title: 'Kas yra Seišelių sostinė?', correctAnswer: 'Viktorija', lat: -4.6, lng: 55.5 },
    // Atvirkščiai klausimai
    { title: 'Kieno sostinė yra Kairas?', correctAnswer: 'Egiptas', lat: 30.0, lng: 31.2 },
    { title: 'Kieno sostinė yra Nairobis?', correctAnswer: 'Kenija', lat: -1.3, lng: 36.8 },
    { title: 'Kieno sostinė yra Abudža?', correctAnswer: 'Nigerija', lat: 9.1, lng: 7.5 },
    { title: 'Kieno sostinė yra Rabatas?', correctAnswer: 'Marokas', lat: 34.0, lng: -6.8 },
    { title: 'Kieno sostinė yra Alžyras?', correctAnswer: 'Alžyras', lat: 36.8, lng: 3.0 },
    { title: 'Kieno sostinė yra Dodoma?', correctAnswer: 'Tanzanija', lat: -6.2, lng: 35.7 },
    { title: 'Kieno sostinė yra Adis Abeba?', correctAnswer: 'Etiopija', lat: 9.0, lng: 38.7 },
    { title: 'Kieno sostinė yra Akra?', correctAnswer: 'Gana', lat: 5.6, lng: -0.2 },
    { title: 'Kieno sostinė yra Kampala?', correctAnswer: 'Uganda', lat: 0.3, lng: 32.6 },
    { title: 'Kieno sostinė yra Kartumas?', correctAnswer: 'Sudanas', lat: 15.5, lng: 32.5 },
    { title: 'Kieno sostinė yra Maputas?', correctAnswer: 'Mozambikas', lat: -25.9, lng: 32.6 },
    { title: 'Kieno sostinė yra Luanda?', correctAnswer: 'Angola', lat: -8.8, lng: 13.2 },
    { title: 'Kieno sostinė yra Bamakas?', correctAnswer: 'Malis', lat: 12.6, lng: -8.0 },
    { title: 'Kieno sostinė yra Uagadugu?', correctAnswer: 'Burkina Faso', lat: 12.4, lng: -1.5 },
    { title: 'Kieno sostinė yra Lilongvė?', correctAnswer: 'Malavis', lat: -13.9, lng: 33.8 },
    { title: 'Kieno sostinė yra Lusaka?', correctAnswer: 'Zambija', lat: -15.4, lng: 28.3 },
    { title: 'Kieno sostinė yra Hararė?', correctAnswer: 'Zimbabvė', lat: -17.8, lng: 31.0 },
    { title: 'Kieno sostinė yra Dakaras?', correctAnswer: 'Senegalas', lat: 14.7, lng: -17.4 },
    { title: 'Kieno sostinė yra Tunisas?', correctAnswer: 'Tunisas', lat: 36.8, lng: 10.2 },
    { title: 'Kieno sostinė yra Tripolis?', correctAnswer: 'Libija', lat: 32.9, lng: 13.2 },
    { title: 'Kieno sostinė yra Jaundė?', correctAnswer: 'Kamerūnas', lat: 3.9, lng: 11.5 },
    { title: 'Kieno sostinė yra Antananaryvas?', correctAnswer: 'Madagaskaras', lat: -18.9, lng: 47.5 },
    { title: 'Kieno sostinė yra Niamėjus?', correctAnswer: 'Nigeris', lat: 13.5, lng: 2.1 },
    { title: 'Kieno sostinė yra N\'Džamena?', correctAnswer: 'Čadas', lat: 12.1, lng: 15.1 },
    { title: 'Kieno sostinė yra Konakris?', correctAnswer: 'Gvinėja', lat: 9.5, lng: -13.7 },
    { title: 'Kieno sostinė yra Kigalis?', correctAnswer: 'Ruanda', lat: -1.9, lng: 30.1 },
    { title: 'Kieno sostinė yra Porto Novas?', correctAnswer: 'Beninas', lat: 6.5, lng: 2.6 },
    { title: 'Kieno sostinė yra Gitega?', correctAnswer: 'Burundis', lat: -3.4, lng: 29.9 },
    { title: 'Kieno sostinė yra Lomė?', correctAnswer: 'Togas', lat: 6.1, lng: 1.2 },
    { title: 'Kieno sostinė yra Fritaunas?', correctAnswer: 'Siera Leonė', lat: 8.5, lng: -13.2 },
    { title: 'Kieno sostinė yra Monrovija?', correctAnswer: 'Liberija', lat: 6.3, lng: -10.8 },
    { title: 'Kieno sostinė yra Nuakšotas?', correctAnswer: 'Mauritanija', lat: 18.1, lng: -15.9 },
    { title: 'Kieno sostinė yra Asmara?', correctAnswer: 'Eritrėja', lat: 15.3, lng: 38.9 },
    { title: 'Kieno sostinė yra Banjulis?', correctAnswer: 'Gambija', lat: 13.5, lng: -16.6 },
    { title: 'Kieno sostinė yra Bisau?', correctAnswer: 'Gvinėja Bissau', lat: 11.9, lng: -15.6 },
    { title: 'Kieno sostinė yra Džibutis?', correctAnswer: 'Džibutis', lat: 11.8, lng: 42.6 },
    { title: 'Kieno sostinė yra Malabas?', correctAnswer: 'Ekvadorinė Gvinėja', lat: 3.8, lng: 8.8 },
    { title: 'Kieno sostinė yra Mbabane?', correctAnswer: 'Svazilandas', lat: -26.3, lng: 31.1 },
    { title: 'Kieno sostinė yra Maseru?', correctAnswer: 'Lesotas', lat: -29.3, lng: 27.5 },
    { title: 'Kieno sostinė yra Librevilis?', correctAnswer: 'Gabonas', lat: 0.4, lng: 9.5 },
    { title: 'Kieno sostinė yra Kinšasa?', correctAnswer: 'Kongo DR', lat: -4.3, lng: 15.3 },
    { title: 'Kieno sostinė yra Brazavilis?', correctAnswer: 'Kongas', lat: -4.3, lng: 15.3 },
    { title: 'Kieno sostinė yra Bangis?', correctAnswer: 'Centrinės Afrikos Respublika', lat: 4.4, lng: 18.6 },
    { title: 'Kieno sostinė yra Džuba?', correctAnswer: 'Pietų Sudanas', lat: 4.9, lng: 31.6 },
    { title: 'Kieno sostinė yra Mogadišas?', correctAnswer: 'Somalis', lat: 2.0, lng: 45.3 },
    { title: 'Kieno sostinė yra Praja?', correctAnswer: 'Kapo Verdes', lat: 14.9, lng: -23.5 },
    { title: 'Kieno sostinė yra Moronis?', correctAnswer: 'Komorai', lat: -11.7, lng: 43.3 },
    { title: 'Kieno sostinė yra Port Luisas?', correctAnswer: 'Mauricijus', lat: -20.2, lng: 57.5 },
    { title: 'Kieno sostinė yra Viktorija?', correctAnswer: 'Seišeliai', lat: -4.6, lng: 55.5 },
  ],
};

const SOUTH_AMERICA_DATA = {
  mountains: [
    { title: 'Kur yra Andų kalnynas (centras)?', lat: -16.5, lng: -68.1, radiusKm: 300 },
    { title: 'Pažymėk Aconcagua kalną', lat: -32.7, lng: -70.0, radiusKm: 80 },
    { title: 'Kur yra Chimborazo kalnas?', lat: -1.5, lng: -78.8, radiusKm: 90 },
    { title: 'Kur yra Cotopaxi kalnas?', lat: -0.7, lng: -78.4, radiusKm: 85 },
    { title: 'Kur yra Huascarán kalnas?', lat: -9.1, lng: -77.6, radiusKm: 95 },
    { title: 'Kur yra Ojos del Salado kalnas?', lat: -27.1, lng: -68.5, radiusKm: 100 },
    { title: 'Kur yra Illimani kalnas?', lat: -16.6, lng: -67.8, radiusKm: 90 },
    { title: 'Kur yra Sajama kalnas?', lat: -18.1, lng: -68.9, radiusKm: 95 },
    { title: 'Kur yra Pico Bolívar?', lat: 8.5, lng: -71.0, radiusKm: 85 },
    { title: 'Kur yra Nevado del Ruiz?', lat: 4.9, lng: -75.3, radiusKm: 90 },
  ],
  'rivers-lakes': [
    { title: 'Kur teka Amazonė (centras)?', lat: -3.0, lng: -60.0, radiusKm: 350 },
    { title: 'Kur yra Titicaca ežeras?', lat: -15.8, lng: -69.3, radiusKm: 180 },
    { title: 'Kur teka Orinoko upė (centras)?', lat: 4.0, lng: -66.0, radiusKm: 280 },
    { title: 'Kur teka Parana upė (centras)?', lat: -25.0, lng: -57.0, radiusKm: 300 },
    { title: 'Kur yra Maracaibo ežeras?', lat: 9.8, lng: -71.6, radiusKm: 200 },
    { title: 'Kur teka Madeira upė (centras)?', lat: -3.4, lng: -58.8, radiusKm: 250 },
    { title: 'Kur teka Negro upė (centras)?', lat: -3.1, lng: -60.2, radiusKm: 240 },
    { title: 'Kur yra Poopo ežeras?', lat: -18.6, lng: -67.1, radiusKm: 150 },
    { title: 'Kur teka São Francisco upė (centras)?', lat: -10.5, lng: -36.4, radiusKm: 260 },
    { title: 'Kur teka Magdalena upė (centras)?', lat: 8.9, lng: -74.4, radiusKm: 220 },
  ],
  'oceans-seas': [
    { title: 'Kur yra Magelano sąsiauris?', lat: -54.0, lng: -71.0, radiusKm: 300 },
    { title: 'Kur yra Drake sąsiauris?', lat: -58.0, lng: -68.0, radiusKm: 350 },
    { title: 'Kur yra Karibų jūra?', lat: 15.0, lng: -75.0, radiusKm: 400 },
    { title: 'Kur yra La Plata įlanka?', lat: -35.0, lng: -57.0, radiusKm: 250 },
    { title: 'Kur yra San Matias įlanka?', lat: -41.0, lng: -64.0, radiusKm: 200 },
    { title: 'Kur yra San Jorge įlanka?', lat: -45.0, lng: -66.0, radiusKm: 180 },
    { title: 'Kur yra Guayaquil įlanka?', lat: -2.5, lng: -80.0, radiusKm: 220 },
    { title: 'Kur yra Paria įlanka?', lat: 10.5, lng: -62.0, radiusKm: 190 },
    { title: 'Kur yra Darien įlanka?', lat: 8.0, lng: -77.5, radiusKm: 200 },
    { title: 'Kur yra Valdez pusiasalis?', lat: -42.5, lng: -63.0, radiusKm: 150 },
  ],
  'islands-peninsulas': [
    { title: 'Kur yra Galapagų salos?', lat: -0.8, lng: -90.3, radiusKm: 200 },
    { title: 'Kur yra Falklando salos?', lat: -51.7, lng: -59.0, radiusKm: 180 },
    { title: 'Kur yra Pietų Džordžijos sala?', lat: -54.3, lng: -36.5, radiusKm: 120 },
    { title: 'Kur yra Velikono sala?', lat: -33.0, lng: -78.8, radiusKm: 100 },
    { title: 'Kur yra Čilojė sala?', lat: -42.6, lng: -73.9, radiusKm: 140 },
    { title: 'Kur yra Marajo sala?', lat: -0.9, lng: -48.4, radiusKm: 200 },
    { title: 'Kur yra Bananal sala?', lat: -11.3, lng: -50.4, radiusKm: 180 },
    { title: 'Kur yra Margarita sala?', lat: 10.9, lng: -64.0, radiusKm: 110 },
    { title: 'Kur yra Trinidadas?', lat: 10.7, lng: -61.0, radiusKm: 130 },
    { title: 'Kur yra Tobago?', lat: 11.2, lng: -60.7, radiusKm: 100 },
  ],
  'countries-capitals': [
    // Pietų Amerika - šalių sostinės
    { title: 'Kas yra Brazilijos sostinė?', correctAnswer: 'Brazilija', lat: -15.8, lng: -47.9 },
    { title: 'Kas yra Argentinos sostinė?', correctAnswer: 'Buenos Airės', lat: -34.6, lng: -58.4 },
    { title: 'Kas yra Čilės sostinė?', correctAnswer: 'Santjagas', lat: -33.4, lng: -70.6 },
    { title: 'Kas yra Kolumbijos sostinė?', correctAnswer: 'Bogota', lat: 4.6, lng: -74.1 },
    { title: 'Kas yra Peru sostinė?', correctAnswer: 'Lima', lat: -12.0, lng: -77.0 },
    { title: 'Kas yra Venesuelos sostinė?', correctAnswer: 'Karakasas', lat: 10.5, lng: -66.9 },
    { title: 'Kas yra Ekvadoro sostinė?', correctAnswer: 'Kitas', lat: -0.2, lng: -78.5 },
    { title: 'Kas yra Bolivijos sostinė?', correctAnswer: 'La Pasas', lat: -16.5, lng: -68.1 },
    { title: 'Kas yra Paragvajaus sostinė?', correctAnswer: 'Asunsjonas', lat: -25.3, lng: -57.6 },
    { title: 'Kas yra Urugvajaus sostinė?', correctAnswer: 'Montevidėjas', lat: -34.9, lng: -56.2 },
    { title: 'Kas yra Gajanos sostinė?', correctAnswer: 'Džordžtaunas', lat: 6.8, lng: -58.2 },
    { title: 'Kas yra Surinamo sostinė?', correctAnswer: 'Paramaribas', lat: 5.9, lng: -55.2 },
    { title: 'Kas yra Prancūzijos Gvianos sostinė?', correctAnswer: 'Kajenas', lat: 4.9, lng: -52.3 },
    // Atvirkščiai klausimai
    { title: 'Kieno sostinė yra Brazilija?', correctAnswer: 'Brazilija', lat: -15.8, lng: -47.9 },
    { title: 'Kieno sostinė yra Buenos Airės?', correctAnswer: 'Argentina', lat: -34.6, lng: -58.4 },
    { title: 'Kieno sostinė yra Santjagas?', correctAnswer: 'Čilė', lat: -33.4, lng: -70.6 },
    { title: 'Kieno sostinė yra Bogota?', correctAnswer: 'Kolumbija', lat: 4.6, lng: -74.1 },
    { title: 'Kieno sostinė yra Lima?', correctAnswer: 'Peru', lat: -12.0, lng: -77.0 },
    { title: 'Kieno sostinė yra Karakasas?', correctAnswer: 'Venesuela', lat: 10.5, lng: -66.9 },
    { title: 'Kieno sostinė yra Kitas?', correctAnswer: 'Ekvadoras', lat: -0.2, lng: -78.5 },
    { title: 'Kieno sostinė yra La Pasas?', correctAnswer: 'Bolivija', lat: -16.5, lng: -68.1 },
    { title: 'Kieno sostinė yra Asunsjonas?', correctAnswer: 'Paragvajus', lat: -25.3, lng: -57.6 },
    { title: 'Kieno sostinė yra Montevidėjas?', correctAnswer: 'Urugvajus', lat: -34.9, lng: -56.2 },
    { title: 'Kieno sostinė yra Džordžtaunas?', correctAnswer: 'Gajana', lat: 6.8, lng: -58.2 },
    { title: 'Kieno sostinė yra Paramaribas?', correctAnswer: 'Surinamas', lat: 5.9, lng: -55.2 },
    { title: 'Kieno sostinė yra Kajenas?', correctAnswer: 'Prancūzijos Gviana', lat: 4.9, lng: -52.3 },
  ],
};

// ===== Helper funkcijos =====

function slugify(s) {
  return s.toLowerCase()
    .replace(/[ąčęėįšųūž]/g, ch => ({
      'ą':'a','č':'c','ę':'e','ė':'e','į':'i','š':'s','ų':'u','ū':'u','ž':'z'
    }[ch] || ch))
    .replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,64);
}

function dedupeById(arr) {
  const seen = new Set();
  return arr.filter(o => !seen.has(o.id) && seen.add(o.id));
}

// ===== Generavimas =====

function generateFromData(data, continent, category) {
  const items = data[category] || [];
  const questions = [];
  
  for (const item of items) {
    const isTextAnswer = category === 'countries-capitals';
    
    if (isTextAnswer) {
      // Šalių/sostinių klausimai - teksto atsakymas
      if (!item.correctAnswer) {
        console.warn(`Trūksta correctAnswer klausimui: ${item.title}`);
        continue; // Praleisti klausimą be correctAnswer
      }
      
      questions.push({
        id: `${continent}-${category}-${slugify(item.title)}`,
        continent,
        category,
        title: item.title,
        answerType: 'text',
        correctAnswer: item.correctAnswer,
        type: 'country',
        // Geometry paliekame, jei reikia žemėlapio vizualizacijos
        geometry: item.lat && item.lng ? {
          kind: 'point',
          lat: item.lat,
          lng: item.lng,
          radiusKm: 200 // Padidintas iki 200 km
        } : undefined
      });
    } else {
      // Kiti klausimai - lokacijos atsakymas
      // Padidinti radiusKm iki 200 km minimum
      const radiusKm = Math.max(item.radiusKm || 200, 200);
      
      questions.push({
        id: `${continent}-${category}-${slugify(item.title)}`,
        continent,
        category,
        title: item.title,
        answerType: 'location',
        type: category === 'mountains' ? 'mountain' : 
              category === 'rivers-lakes' ? 'river' : 
              category === 'oceans-seas' ? 'bay' : 
              category === 'islands-peninsulas' ? 'island' : 'custom',
        geometry: {
          kind: 'point',
          lat: item.lat,
          lng: item.lng,
          radiusKm: radiusKm
        }
      });
    }
  }
  
  return questions;
}

// ===== Balansas iki 100 / kategorijai =====

function balanceToTarget(list, contKey, catKey, target) {
  let arr = [...list];
  
  if (arr.length >= target) {
    return arr.slice(0, target);
  }
  
  // Jei trūksta, kartojame esamus
  let i = 0;
  while (arr.length < target && list.length > 0) {
    const base = list[i % list.length];
    
    if (base.answerType === 'text') {
      // Teksto klausimams - tiesiog kartojame
      const id = `${base.id}-var-${arr.length}`;
      arr.push({
        ...base,
        id,
      });
    } else {
      // Lokacijos klausimams - su mažais poslinkiais
      const g = base.geometry;
      if (g?.kind === 'point') {
        const dLat = (Math.random() - 0.5) * 0.5; // ±0.25°
        const dLng = (Math.random() - 0.5) * 0.5;
        const lat = Math.max(-85, Math.min(85, g.lat + dLat));
        const lng = Math.max(-180, Math.min(180, g.lng + dLng));
        const id = `${base.id}-var-${arr.length}`;
        
        arr.push({
          ...base,
          id,
          title: base.title.replace(/\?$/, ' (apylinkė)?'),
          geometry: {
            ...g,
            lat,
            lng,
            radiusKm: Math.max(200, Math.min(400, (g.radiusKm || 200) + (Math.random() * 30 - 15)))
          }
        });
      }
    }
    i++;
  }
  
  return arr.slice(0, target);
}

// ===== Integracija su polygon booster =====

function injectBooster(cont) {
  const add = booster[cont] || [];
  const out = [];
  
  for (const b of add) {
    if (b.geometry?.kind === 'polygon') {
      out.push({
        id: `${cont}-${b.category}-${slugify(b.title)}`,
        continent: cont,
        category: b.category,
        title: b.title,
        geometry: { kind: 'polygon', coordinates: b.geometry.coordinates }
      });
    } else if (b.geometry?.kind === 'point') {
      out.push({
        id: `${cont}-${b.category}-${slugify(b.title)}`,
        continent: cont,
        category: b.category,
        title: b.title,
        geometry: {
          kind: 'point',
          lat: b.geometry.lat,
          lng: b.geometry.lng,
          radiusKm: b.geometry.radiusKm ?? 200
        }
      });
    }
  }
  return out;
}

// ===== MAIN =====

function main() {
  if (!fs.existsSync(OUT_DIR)) {
    fs.mkdirSync(OUT_DIR, { recursive: true });
  }
  
  const all = [];
  const CATS = [
    { key: 'mountains', target: 100 },
    { key: 'rivers-lakes', target: 100 },
    { key: 'oceans-seas', target: 100 },
    { key: 'islands-peninsulas', target: 100 },
    { key: 'countries-capitals', target: 100 }
  ];
  
  // Afrika
  console.log('→ Generuoju Afrikos klausimus...');
  const africaData = AFRICA_DATA;
  const africaBoosted = injectBooster('africa');
  
  for (const cat of CATS) {
    const base = generateFromData(africaData, 'africa', cat.key);
    const boosted = africaBoosted.filter(x => x.category === cat.key);
    const combined = [...base, ...boosted];
    const balanced = balanceToTarget(combined, 'africa', cat.key, cat.target);
    const uniq = dedupeById(balanced);
    
    console.log(`  ✓ ${cat.key}: ${uniq.length} klausimų`);
    all.push(...uniq);
  }
  
  // Pietų Amerika
  console.log('→ Generuoju Pietų Amerikos klausimus...');
  const saData = SOUTH_AMERICA_DATA;
  const saBoosted = injectBooster('south-america');
  
  for (const cat of CATS) {
    const base = generateFromData(saData, 'south-america', cat.key);
    const boosted = saBoosted.filter(x => x.category === cat.key);
    const combined = [...base, ...boosted];
    const balanced = balanceToTarget(combined, 'south-america', cat.key, cat.target);
    const uniq = dedupeById(balanced);
    
    console.log(`  ✓ ${cat.key}: ${uniq.length} klausimų`);
    all.push(...uniq);
  }
  
  // Finalinis unikalumas
  const final = dedupeById(all);
  
  console.log(`\n✓ Iš viso sugeneruota: ${final.length} klausimų`);
  console.log(`  - Afrika: ${final.filter(q => q.continent === 'africa').length}`);
  console.log(`  - Pietų Amerika: ${final.filter(q => q.continent === 'south-america').length}`);
  
  fs.writeFileSync(OUT_FILE, JSON.stringify(final, null, 2), 'utf-8');
  console.log(`\n💾 Išsaugota: ${OUT_FILE}`);
}

main();
