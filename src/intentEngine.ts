import { NlpManager } from 'node-nlp';

export async function deteksiIntent(teksUser: string, bahasa = 'id') {
  // 1. Inisialisasi manager baru (kosong tanpa data training)
  const manager = new NlpManager({ languages: ['en', 'id'], forceNER: true });

  try {
    // 2. Load model yang sudah disimpan sebelumnya
    await manager.load('./model.nlp');
    
    // 3. Proses teks dari user
    const response = await manager.process(bahasa, teksUser);
    
    // 4. Kembalikan hasil analisis intent
    return response;
  } catch (error) {
    console.error("Gagal memuat model. Pastikan file 'model.nlp' sudah ada.", error);
  }
}