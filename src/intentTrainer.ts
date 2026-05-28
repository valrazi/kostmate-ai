import {NlpManager} from 'node-nlp'
async function main() {
  // 1. Inisialisasi NlpManager dengan bahasa yang didukung (en dan id)
  const manager = new NlpManager({ languages: ['en', 'id'], forceNER: true });

  // ==========================================
  // DATA TRAINING: BAHASA INGGRIS (en)
  // ==========================================
  const englishGreetings = [
    "hello", "hi", "hey", "greetings", "hello there", "hey there", "hi there", 
    "good morning", "good afternoon", "good evening", "howdy", "whats up", 
    "what is up", "how are you", "how are things", "how is it going", 
    "how have you been", "pleased to meet you", "nice to meet you", 
    "good to see you", "long time no see", "its been a while", "hey buddy", 
    "yo", "hi ya", "hello friend", "morning", "afternoon", "evening", 
    "how goes it", "how are you doing", "whats new", "what is new", 
    "howdy partner", "sup", "great to see you", "lovely to meet you", 
    "welcome", "hello computer", "hi bot", "hello assistant", "hey computer", 
    "hey bot", "anybody home", "is anyone there", "hello world", "hi everyone", 
    "hey guys", "good day", "top of the morning"
  ];

  englishGreetings.forEach(utterance => {
    manager.addDocument('en', utterance, 'greetings');
  });

  // ==========================================
  // DATA TRAINING: BAHASA INDONESIA (id)
  // ==========================================
  const indonesianGreetings = [
    "halo", "hai", "helo", "hei", "assalamualaikum", "sampurasun", "kulanuwun", 
    "selamat pagi", "selamat siang", "selamat sore", "selamat malam", "selamat siang menjelang sore", 
    "apa kabar", "bagaimana kabarnya", "gimana kabarnya", "pagi", "siang", "sore", "malam", 
    "halo juga", "hai juga", "oi", "woi", "hallo", "permisi", 
    "halo min", "halo admin", "hai bot", "halo bot", "halo asisten", 
    "pagi dunia", "halo semuanya", "hai teman-teman", "hei bro", "halo bro", 
    "halo sis", "hai sis", "halo guys", "hai guys", "halo kak",
  ];

  indonesianGreetings.forEach(utterance => {
    manager.addDocument('id', utterance, 'greetings');
  });

  // ==========================================
  // TRAINING & SAVING
  // ==========================================
  console.log('Sedang melatih model... Mohon tunggu.');
  await manager.train();
  manager.save();
  console.log('Model berhasil dilatih dan disimpan!\n');

  // ==========================================
  // UJI COBA / TESTING INTENT DETECTION
  // ==========================================
  console.log('--- Hasil Uji Coba Intent ---');

  // Test Case Bahasa Inggris
  const testEn = await manager.process('en', 'Hey there! How is it going?');
  console.log(`Input (EN): "${testEn.utterance}"`);
  console.log(`Intent    : ${testEn.intent}`);
  console.log(`Score     : ${(testEn.score * 100).toFixed(2)}%\n`);

  // Test Case Bahasa Indonesia
  const testId = await manager.process('id', 'Permisi selamat pagi admin');
  console.log(`Input (ID): "${testId.utterance}"`);
  console.log(`Intent    : ${testId.intent}`);
  console.log(`Score     : ${(testId.score * 100).toFixed(2)}%\n`);

  // Test Case Variasi Slang/Typo Bahasa Indonesia
  const testIdSlang = await manager.process('id', 'woi bro apa kabar');
  console.log(`Input (ID Slang): "${testIdSlang.utterance}"`);
  console.log(`Intent          : ${testIdSlang.intent}`);
  console.log(`Score           : ${(testIdSlang.score * 100).toFixed(2)}%`);
}

main();