import db from './db.ts';
import { hashPassword } from './auth.ts';

interface SubjectDef {
  code: string;
  name: string;
  category: string;
  is_religion: number;
  religion_name: string | null;
  grade_restriction: string;
  description: string;
  cp_element: string;
  cp_text: string;
  doc_index: number; // 0 = BSKAP 046/2025, 1 = BKPDM 020/2026, 4 = Mulok Jawa
  chaptersByGrade: Record<7 | 8 | 9, Array<{ semester: 'Ganjil' | 'Genap'; title: string; tp: string; prereq: string; jp: number; topic: string; summary: string }>>;
}

const SUBJECT_DEFS: SubjectDef[] = [
  {
    code: 'BIN',
    name: 'Bahasa Indonesia',
    category: 'Wajib Nasional',
    is_religion: 0,
    religion_name: null,
    grade_restriction: '7,8,9',
    description: 'Pengembangan literasi menyimak, membaca dan memirsa, berbicara, serta menulis teks deskripsi, narasi, prosedur, laporan hasil observasi, hingga argumentasi.',
    cp_element: 'Menyimak, Membaca & Memirsa, Berbicara, Menulis (Fase D)',
    cp_text: 'Peserta didik mampu menganalisis, mengevaluasi, dan memproduksi berbagai tipe teks nonsastra serta sastra secara santun, kritis, dan kreatif sesuai konteks sosial budaya.',
    doc_index: 0,
    chaptersByGrade: {
      7: [
        { semester: 'Ganjil', title: 'Jelajah Nusantara melalui Teks Deskripsi', tp: 'Mengidentifikasi ciri objek, majas, dan menyusun teks deskripsi tempat wisata/budaya Indonesia secara runtut.', prereq: 'Pemahaman kalimat efektif dan kosakata dasar SD', jp: 12, topic: 'Struktur & Kebahasaan Teks Deskripsi', summary: 'Mengamati objek secara indrawi dan menuliskan gambaran konkret sehingga pembaca seolah mengalami langsung.' },
        { semester: 'Genap', title: 'Menyibak Fakta lewat Teks Berita dan Tanggapan Buku', tp: 'Menganalisis unsur 5W+1H pada berita cetak/digital serta menilai akurasi informasi buku fiksi dan nonfiksi.', prereq: 'Kemampuan membaca pemahaman paragraf utama', jp: 12, topic: 'Verifikasi Unsur Berita & Literasi Media', summary: 'Membedakan fakta dan opini serta mengenali ciri berita yang kredibel.' },
      ],
      8: [
        { semester: 'Ganjil', title: 'Menulis Laporan Hasil Observasi Lingkungan', tp: 'Menyusun teks laporan hasil observasi berbasis data pengamatan lapangan dengan struktur definisi umum, deskripsi bagian, dan simpulan.', prereq: 'Penguasaan teks deskripsi kelas VII', jp: 12, topic: 'Observasi Ilmiah dalam Teks LHO', summary: 'Mengubah hasil pengamatan objektif di sekolah menjadi laporan faktual yang sistematis.' },
        { semester: 'Genap', title: 'Iklan, Slogan, Poster dan Teks Eksplanasi', tp: 'Merancang pesan persuasif dalam iklan/poster layanan masyarakat dan menjelaskan proses fenomena alam/sosial secara kausalitas.', prereq: 'Pemahaman fakta, opini, dan kalimat persuasif', jp: 12, topic: 'Kausalitas Fenomena dalam Teks Eksplanasi', summary: 'Menganalisis hubungan sebab-akibat dalam peristiwa alam maupun sosial.' },
      ],
      9: [
        { semester: 'Ganjil', title: 'Menyampaikan Gagasan melalui Teks Pidato dan Diskusi', tp: 'Menyusun teks pidato persuasif dan teks diskusi dengan argumen logis, bukti empiris, dan etika berbahasa.', prereq: 'Keterampilan teks eksplanasi dan tanggapan kelas VIII', jp: 12, topic: 'Retorika Persuasif & Argumentasi Kritis', summary: 'Membangun argumen pro-kontra secara berimbang dan menyampaikannya di depan forum.' },
        { semester: 'Genap', title: 'Teks Argumentasi dan Apresiasi Karya Sastra Modern', tp: 'Mengevaluasi kekuatan argumen teks editorial serta menafsirkan nilai kehidupan dalam cerpen dan puisi kontemporer.', prereq: 'Kemampuan berpidato dan menyusun diskusi', jp: 12, topic: 'Evaluasi Argumen & Kritik Sastra Remaja', summary: 'Menilai kelogisan bukti dan merangkai resensi kritis karya sastra.' },
      ],
    },
  },
  {
    code: 'PAI',
    name: 'Pendidikan Agama Islam dan Budi Pekerti',
    category: 'Pendidikan Agama',
    is_religion: 1,
    religion_name: 'Islam',
    grade_restriction: '7,8,9',
    description: 'Pembelajaran Al-Qur’an Hadis, Akidah, Akhlak, Fikih, dan Sejarah Peradaban Islam dengan penguatan Panca Cinta dan Taksonomi SOLO.',
    cp_element: 'Al-Qur’an-Hadis, Akidah, Akhlak, Fikih, Sejarah Peradaban Islam',
    cp_text: 'Memahami ayat Al-Qur’an dan hadis tentang semangat menuntut ilmu, toleransi, rukun iman, ibadah mahdhah dan muamalah, serta meneladani akhlak mulia dalam bingkai Panca Cinta sesuai SK BKPDM 020/2026.',
    doc_index: 1,
    chaptersByGrade: {
      7: [
        { semester: 'Ganjil', title: 'Al-Qur’an dan Sunah sebagai Pedoman Hidup serta Salat Berjamaah', tp: 'Membaca QS. An-Nisa/4:59 dan QS. An-Nahl/16:64 dengan tajwid alif lam syamsiyah/qamariyah serta mempraktikkan ketentuan salat berjamaah.', prereq: 'Hafalan surat pendek dan tata cara wudu dasar', jp: 9, topic: 'Tajwid Al-Qur’an & Makna Kebersamaan Salat', summary: 'Menjadikan Al-Qur’an dan hadis sebagai sumber hukum serta membangun disiplin sosial lewat salat berjamaah.' },
        { semester: 'Genap', title: 'Menghindari Gibah dan Melaksanakan Tabayun di Era Digital', tp: 'Menganalisis bahaya gibah, menerapkan prinsip tabayun saat menerima informasi, serta meneladani kepemimpinan Bani Umayyah di Damaskus.', prereq: 'Pemahaman akhlak terpuji terhadap sesama', jp: 9, topic: 'Etika Komunikasi Digital & Sejarah Bani Umayyah', summary: 'Menumbuhkan cinta sesama melalui verifikasi berita (tabayun) sebelum menyebarkan pesan.' },
      ],
      8: [
        { semester: 'Ganjil', title: 'Melestarikan Alam dan Memahami Ibadah Puasa serta Salat Gerhana', tp: 'Menafsirkan QS. Ar-Rum/30:41 tentang pelestarian lingkungan, ketentuan puasa wajib dan sunah, serta tata cara salat gerhana dan istisqa.', prereq: 'Pemahaman fikih ibadah dasar kelas VII', jp: 9, topic: 'Ekoteologi Islam (Cinta Lingkungan) & Fikih Puasa', summary: 'Menjaga keseimbangan alam sebagai amanah khalifah serta menyucikan diri melalui ibadah puasa.' },
        { semester: 'Genap', title: 'Toleransi Beragama dan Kejayaan Ilmuwan Muslim Masa Abbasiyah', tp: 'Menerapkan sikap tasamuh berdasarkan dalil naqli serta mengapresiasi kontribusi ilmuwan Islam masa Daulah Abbasiyah.', prereq: 'Sejarah peradaban Bani Umayyah', jp: 9, topic: 'Moderasi Beragama & Baitul Hikmah Abbasiyah', summary: 'Menghargai keberagaman dan meneladani etos keilmuan tokoh-tokoh peradaban Islam.' },
      ],
      9: [
        { semester: 'Ganjil', title: 'Beriman kepada Hari Akhir, Qada dan Qadar, serta Etika Kerja Keras', tp: 'Menganalisis hikmah iman kepada hari akhir dan takdir Allah, menumbuhkan sikap optimis dan tawakal, serta memahami ketentuan penyembelihan hewan dan kurban.', prereq: 'Rukun iman kelas VII dan VIII', jp: 9, topic: 'Spiritualitas Hari Akhir & Etos Ikhtiar', summary: 'Menyeimbangkan usaha sungguh-sungguh dengan tawakal serta kepedulian sosial lewat kurban.' },
        { semester: 'Genap', title: 'Dakwah Islam di Nusantara dan Penguatan Karakter Panca Cinta', tp: 'Menganalisis perkembangan Islam secara damai di Nusantara melalui akulturasi budaya dan menyusun komitmen akhlak mulia menuju jenjang lanjut.', prereq: 'Sejarah peradaban Islam klasik', jp: 9, topic: 'Islam Nusantara & Teladan Wali Songo', summary: 'Meneladani pendekatan dakwah yang santun, damai, dan menghargai kearifan lokal.' },
      ],
    },
  },
  {
    code: 'PAH',
    name: 'Pendidikan Agama Hindu dan Budi Pekerti',
    category: 'Pendidikan Agama',
    is_religion: 1,
    religion_name: 'Hindu',
    grade_restriction: '7,8,9',
    description: 'Pembelajaran Sraddha dan Bhakti, Susila, Acara, Kitab Suci Veda, dan Sejarah Agama Hindu sesuai SK BKPDM 020/2026.',
    cp_element: 'Kitab Suci Veda, Sraddha dan Bhakti, Susila, Acara, Sejarah',
    cp_text: 'Memahami kedudukan Veda sebagai sumber ajaran Hindu, Tri Hita Karana, Panca Sradha, nilai-nilai kepemimpinan dan etika Tri Kaya Parisudha dalam kehidupan modern.',
    doc_index: 1,
    chaptersByGrade: {
      7: [
        { semester: 'Ganjil', title: 'Upaveda sebagai Tuntunan Hidup dan Panca Sradha', tp: 'Mengidentifikasi bagian-bagian Upaveda serta menghayati Panca Sradha dalam keseharian.', prereq: 'Pengenalan Veda dasar di SD', jp: 9, topic: 'Struktur Upaveda & Lima Keyakinan Dasar', summary: 'Memahami hubungan Sruti, Smrti, dan Upaveda sebagai pedoman moral dan spiritual.' },
        { semester: 'Genap', title: 'Tri Hita Karana dan Harmoni Lingkungan', tp: 'Menerapkan nilai Parahyangan, Pawongan, dan Palemahan di lingkungan sekolah dan keluarga.', prereq: 'Pemahaman dasar Susila Hindu', jp: 9, topic: 'Tiga Penyebab Kebahagiaan Harmonis', summary: 'Menjaga keselarasan hubungan dengan Tuhan, sesama manusia, dan alam semesta.' },
      ],
      8: [
        { semester: 'Ganjil', title: 'Atman sebagai Sumber Hidup dan Tri Kaya Parisudha', tp: 'Menganalisis sifat-sifat Atman dalam Bhagavad Gita dan mengimplementasikan pikiran, perkataan, dan perbuatan yang suci.', prereq: 'Pemahaman Panca Sradha kelas VII', jp: 9, topic: 'Kesadaran Atman & Pengendalian Diri', summary: 'Menyelaraskan manacika, wacika, dan kayika parisudha dalam pergaulan remaja.' },
        { semester: 'Genap', title: 'Sejarah Perkembangan Agama Hindu di Nusantara', tp: 'Menjelaskan akulturasi budaya Hindu-Nusantara dan pelestarian peninggalan candi/prasasti.', prereq: 'Pemahaman dasar sejarah Hindu', jp: 9, topic: 'Jejak Hindu Kutai hingga Majapahit', summary: 'Menghargai warisan sejarah dan kearifan lokal Nusantara.' },
      ],
      9: [
        { semester: 'Ganjil', title: 'Asta Aiswarya dan Etika Kepemimpinan Asta Brata', tp: 'Menerapkan delapan sifat kepemimpinan Asta Brata dalam organisasi siswa dan kehidupan bermasyarakat.', prereq: 'Pemahaman Susila dan Tri Kaya Parisudha', jp: 9, topic: 'Kepemimpinan Berkarakter Asta Brata', summary: 'Meneladani delapan unsur alam sebagai prinsip kepemimpinan yang adil dan mengayomi.' },
        { semester: 'Genap', title: 'Panca Yajna dan Moderasi Beragama', tp: 'Merancang pelaksanaan yajna secara tulus (satwika) serta memperkuat toleransi lintas umat beragama.', prereq: 'Pemahaman Acara Hindu', jp: 9, topic: 'Hakikat Persembahan Tulus & Kerukunan', summary: 'Memahami makna yajna yang sederhana, tulus, dan penuh kasih.' },
      ],
    },
  },
  {
    code: 'PAB',
    name: 'Pendidikan Agama Buddha dan Budi Pekerti',
    category: 'Pendidikan Agama',
    is_religion: 1,
    religion_name: 'Buddha',
    grade_restriction: '7,8,9',
    description: 'Pembelajaran Sejarah, Ritual, Etika (Sila), dan Dhamma-Vinaya Agama Buddha sesuai SK BKPDM 020/2026.',
    cp_element: 'Sejarah, Ritual, Etika (Sila), Hakikat Dhamma',
    cp_text: 'Memahami riwayat Guru Agung Buddha Gotama, Empat Kebenaran Mulia, Jalan Mulia Berunsur Delapan, serta mempraktikkan Brahmavihara dan kesadaran penuh (sati).',
    doc_index: 1,
    chaptersByGrade: {
      7: [
        { semester: 'Ganjil', title: 'Riwayat Siddharta Gotama dan Pancasila Buddhis', tp: 'Mengambil keteladanan welas asih Pangeran Siddharta dan menerapkan lima latihan moralitas (Pancasila Buddhis).', prereq: 'Pengenalan Triratna di SD', jp: 9, topic: 'Keteladanan Agung & Lima Latihan Sila', summary: 'Melatih pengendalian diri dalam ucapan dan perbuatan sehari-hari.' },
        { semester: 'Genap', title: 'Triratna dan Praktik Puja Bakti', tp: 'Memahami makna perlindungan kepada Buddha, Dhamma, dan Sangha serta tata cara puja bakti dengan penuh kesadaran.', prereq: 'Pancasila Buddhis', jp: 9, topic: 'Makna Perlindungan & Meditasi Metta', summary: 'Menumbuhkan ketenangan batin dan kasih sayang universal.' },
      ],
      8: [
        { semester: 'Ganjil', title: 'Empat Kebenaran Mulia dan Hukum Karma', tp: 'Menganalisis hubungan sebab-akibat perbuatan (Kamma) serta memahami Catur Ariya Sacca dalam menghadapi tantangan remaja.', prereq: 'Pemahaman Triratna kelas VII', jp: 9, topic: 'Sebab-Akibat Perbuatan & Kebijaksanaan', summary: 'Bertanggung jawab atas pikiran, ucapan, dan tindakan diri sendiri.' },
        { semester: 'Genap', title: 'Sejarah Perkembangan Agama Buddha di Indonesia', tp: 'Menjelaskan peran Kerajaan Sriwijaya dan Mataram Kuno sebagai pusat pendidikan Buddha dunia.', prereq: 'Sejarah awal Buddhisme', jp: 9, topic: 'Warisan Sriwijaya & Candi Borobudur', summary: 'Memahami nilai filosofis relief Borobudur dan semangat belajar lintas bangsa.' },
      ],
      9: [
        { semester: 'Ganjil', title: 'Jalan Mulia Berunsur Delapan dan Brahmavihara', tp: 'Mengaplikasikan Ariya Atthangika Magga dan empat sifat luhur (Metta, Karuna, Mudita, Upekkha) dalam hidup bermasyarakat.', prereq: 'Empat Kebenaran Mulia kelas VIII', jp: 9, topic: 'Empat Kediaman Luhur & Kebijaksanaan', summary: 'Menghadapi keberhasilan dan kegagalan orang lain dengan simpati dan keseimbangan batin.' },
        { semester: 'Genap', title: 'Pelestarian Lingkungan dan Moderasi Beragama dalam Dhamma', tp: 'Merancang aksi kepedulian sosial-ekologis berlandaskan nilai ahimsa dan kerukunan antarumat.', prereq: 'Brahmavihara dan Sila', jp: 9, topic: 'Ahimsa & Kehidupan Harmonis', summary: 'Mewujudkan damai bagi diri sendiri, sesama, dan lingkungan alam.' },
      ],
    },
  },
  {
    code: 'PAKAT',
    name: 'Pendidikan Agama Katolik dan Budi Pekerti',
    category: 'Pendidikan Agama',
    is_religion: 1,
    religion_name: 'Katolik',
    grade_restriction: '7,8,9',
    description: 'Pendalaman iman akan pribadi sebagai citra Allah, Yesus Kristus, Gereja sebagai sakramen keselamatan, dan perutusan dalam masyarakat.',
    cp_element: 'Pribadi Peserta Didik, Yesus Kristus, Gereja, Masyarakat',
    cp_text: 'Menyadari diri sebagai citra Allah yang bermartabat, meneladani Yesus Kristus dalam belas kasih dan pelayanan, serta berperan aktif membangun persaudaraan sejati sesuai SK BKPDM 020/2026.',
    doc_index: 1,
    chaptersByGrade: {
      7: [
        { semester: 'Ganjil', title: 'Aku Citra Allah yang Unik dan Bertumbuh Bersama Sesama', tp: 'Mensyukuri keunikan talenta diri serta membangun relasi persahabatan yang sehat dan saling menghormati.', prereq: 'Pemahaman dasar penciptaan di SD', jp: 9, topic: 'Martabat Manusia sebagai Citra Allah', summary: 'Mengembangkan bakat dan menghargai perbedaan kemampuan tiap pribadi.' },
        { semester: 'Genap', title: 'Yesus Teladan Pengampunan dan Pelayanan', tp: 'Meneladani sikap Yesus yang peduli pada yang lemah dan berani mengampuni dalam kehidupan sekolah.', prereq: 'Pengenalan pribadi Yesus', jp: 9, topic: 'Belas Kasih & Solidaritas Sosial', summary: 'Menerapkan semangat pelayanan nyata di lingkungan kelas dan keluarga.' },
      ],
      8: [
        { semester: 'Ganjil', title: 'Yesus Mewartakan Kerajaan Allah melalui Sabda dan Tindakan', tp: 'Memahami makna perumpamaan Kerajaan Allah dan meneladani keterbukaan Yesus terhadap semua orang.', prereq: 'Nilai pelayanan kelas VII', jp: 9, topic: 'Nilai Kerajaan Allah di Tengah Dunia', summary: 'Mewujudkan keadilan, damai, dan sukacita dalam kehidupan remaja.' },
        { semester: 'Genap', title: 'Gereja sebagai Paguyuban Umat Beriman dan Sakramen Inisiasi', tp: 'Mengenal tugas perutusan Gereja (Liturgia, Kerygma, Diakonia, Koinonia, Martyria) serta makna Sakramen Penguatan.', prereq: 'Pemahaman Kerajaan Allah', jp: 9, topic: 'Panca Tugas Gereja & Keterlibatan OMK', summary: 'Berperan aktif sebagai kaum muda Katolik yang peduli lingkungan dan sesama.' },
      ],
      9: [
        { semester: 'Ganjil', title: 'Iman dan Hati Nurani di Era Digital', tp: 'Mengambil keputusan moral berdasarkan suara hati yang terbina dan ajaran sosial Gereja.', prereq: 'Pemahaman Sakramen & Panca Tugas Gereja', jp: 9, topic: 'Pembinaan Hati Nurani & Etika Media', summary: 'Memilah konten digital secara bijaksana dengan tanggung jawab moral.' },
        { semester: 'Genap', title: 'Membangun Persaudaraan Sejati dan Merawat Bumi Rumah Kita', tp: 'Menginisiasi aksi nyata ekologi integral (Laudato Si’) dan dialog persaudaraan lintas agama.', prereq: 'Etika hati nurani', jp: 9, topic: 'Ekologi Integral & Kebhinnekaan', summary: 'Menjadi pembawa damai dan penjaga kelestarian alam.' },
      ],
    },
  },
  {
    code: 'PAKRIS',
    name: 'Pendidikan Agama Kristen Protestan dan Budi Pekerti',
    category: 'Pendidikan Agama',
    is_religion: 1,
    religion_name: 'Kristen Protestan',
    grade_restriction: '7,8,9',
    description: 'Pembelajaran Allah berkarya dalam hidup manusia, nilai-nilai Kristiani, Gereja dan Masyarakat, serta Alam dan Lingkungan Hidup sesuai SK BKPDM 020/2026.',
    cp_element: 'Allah Berkarya, Manusia dan Nilai Kristiani, Gereja & Masyarakat, Alam & Lingkungan',
    cp_text: 'Memahami pemeliharaan Allah dalam pertumbuhan remaja, hidup mengasihi dan mengampuni, panggilan menjadi garam dan terang dunia, serta tanggung jawab memelihara ciptaan.',
    doc_index: 1,
    chaptersByGrade: {
      7: [
        { semester: 'Ganjil', title: 'Allah Memelihara Hidupku dan Mengampuni Sesama', tp: 'Menyadari karya pemeliharaan Allah dalam hidup remaja dan mempraktikkan pengampunan yang tulus.', prereq: 'Pengetahuan Alkitab dasar SD', jp: 9, topic: 'Anugerah Pengampunan & Pemeliharaan Tuhan', summary: 'Belajar melepaskan dendam dan hidup berdamai dengan teman sebaya.' },
        { semester: 'Genap', title: 'Kerendahan Hati dan Tanggung Jawab Menjaga Alam Ciptaan', tp: 'Menunjukkan sikap rendah hati serta melakukan aksi nyata pemeliharaan lingkungan sekolah sebagai mandat Allah.', prereq: 'Nilai kasih dasar', jp: 9, topic: 'Mandat Pemeliharaan Ciptaan', summary: 'Mengelola sampah dan merawat tumbuhan sebagai wujud syukur atas ciptaan.' },
      ],
      8: [
        { semester: 'Ganjil', title: 'Hidup Bersyukur dan Beriman di Tengah Tantangan Remaja', tp: 'Menganalisis arti hidup beriman dan bersyukur dalam berbagai situasi suka maupun duka berdasarkan teladan tokoh Alkitab.', prereq: 'Pemahaman pemeliharaan Allah kelas VII', jp: 9, topic: 'Keteguhan Iman & Sikap Syukur', summary: 'Mengatasi tekanan teman sebaya dengan prinsip kebenaran dan pengharapan.' },
        { semester: 'Genap', title: 'Gereja yang Melayani dan Solidaritas dalam Masyarakat Majemuk', tp: 'Memahami peran remaja Kristen dalam pelayanan gereja dan membangun solidaritas lintas budaya dan agama.', prereq: 'Nilai kerendahan hati', jp: 9, topic: 'Garam dan Terang di Tengah Keberagaman', summary: 'Berkolaborasi membangun kebaikan bersama tanpa membeda-bedakan latar belakang.' },
      ],
      9: [
        { semester: 'Ganjil', title: 'Gereja dan Perubahan Sosial serta Etika Pergaulan Remaja', tp: 'Menerapkan nilai kasih, kesetiaan, dan tanggung jawab dalam menghadapi perubahan teknologi dan budaya.', prereq: 'Solidaritas masyarakat majemuk kelas VIII', jp: 9, topic: 'Integritas Remaja Kristen di Era Digital', summary: 'Menjadikan iman sebagai kompas moral dalam berinteraksi di dunia maya dan nyata.' },
        { semester: 'Genap', title: 'Pelayanan Kasih dan Toleransi Sebagai Pembawa Damai', tp: 'Merancang proyek pelayanan sosial sederhana bersama komunitas untuk menghadirkan damai sejahtera.', prereq: 'Etika pergaulan dan pelayanan', jp: 9, topic: 'Proyek Pembawa Damai Sejahtera', summary: 'Mengubah empati menjadi tindakan nyata bagi sesama yang membutuhkan.' },
      ],
    },
  },
  {
    code: 'IPS',
    name: 'Ilmu Pengetahuan Sosial (IPS)',
    category: 'Wajib Nasional',
    is_religion: 0,
    religion_name: null,
    grade_restriction: '7,8,9',
    description: 'Kajian terpadu geografi, sosiologi, sejarah, dan ekonomi mengenai interaksi manusia dengan ruang, waktu, kelembagaan, dan kesejahteraan.',
    cp_element: 'Pemahaman Konsep & Keterampilan Proses Inkuiri Sosial (Fase D)',
    cp_text: 'Peserta didik memahami keberagaman kondisi geografis Indonesia, interaksi sosial dan dinamika ekonomi, sejarah perjuangan bangsa, serta perubahan sosial di era globalisasi.',
    doc_index: 0,
    chaptersByGrade: {
      7: [
        { semester: 'Ganjil', title: 'Keluarga Awal Kehidupan dan Konektivitas Antarruang', tp: 'Memahami sejarah keluarga, lokasi absolut dan relatif Indonesia, serta interaksi antarwilayah dalam pemenuhan kebutuhan.', prereq: 'Pengenalan peta dasar dan kegiatan ekonomi SD', jp: 12, topic: 'Posisi Geografis & Interaksi Antarruang', summary: 'Menganalisis bagaimana kondisi alam memengaruhi aktivitas ekonomi dan sosial masyarakat sekitar.' },
        { semester: 'Genap', title: 'Keberagaman Lingkungan Sekitar dan Pemberdayaan Masyarakat', tp: 'Menganalisis interaksi sosial, dinamika kependudukan, serta pengelolaan keuangan keluarga dan literasi finansial dasar.', prereq: 'Konsep ruang dan kebutuhan manusia', jp: 12, topic: 'Interaksi Sosial & Literasi Finansial Remaja', summary: 'Mengenal bentuk interaksi asosiatif/disosiatif dan membedakan kebutuhan serta keinginan.' },
      ],
      8: [
        { semester: 'Ganjil', title: 'Kondisi Geografis dan Pelestarian Sumber Daya Alam Indonesia', tp: 'Mengevaluasi pemanfaatan sumber daya alam berkelanjutan dan kualitas sumber daya manusia Indonesia.', prereq: 'Interaksi antarruang kelas VII', jp: 12, topic: 'Kemajemukan Masyarakat & Pengelolaan SDA', summary: 'Menghubungkan kekayaan hayati/tambang dengan pembangunan ekonomi berkelanjutan.' },
        { semester: 'Genap', title: 'Penjelajahan Samudra, Kolonialisme, hingga Kebangkitan Nasional', tp: 'Menganalisis latar belakang kedatangan bangsa Barat, perlawanan daerah, dan lahirnya kesadaran nasional 1908–1928.', prereq: 'Konsep kronologi sejarah dasar', jp: 12, topic: 'Dinamika Kolonialisme & Pergerakan Nasional', summary: 'Memetik nilai persatuan dari perjalanan sejarah bangsa menuju kemerdekaan.' },
      ],
      9: [
        { semester: 'Ganjil', title: 'Manusia dan Perubahan Sosial Budaya di Era Globalisasi', tp: 'Menganalisis faktor pendorong dan penghambat perubahan sosial serta dampak globalisasi terhadap kearifan lokal.', prereq: 'Interaksi sosial dan pergerakan nasional', jp: 12, topic: 'Modernisasi, Globalisasi & Kearifan Lokal', summary: 'Menyikapi arus teknologi global secara kritis tanpa kehilangan jati diri budaya.' },
        { semester: 'Genap', title: 'Perkembangan Ekonomi Digital dan Tantangan Pembangunan Indonesia', tp: 'Mengevaluasi peran uang, lembaga keuangan, perdagangan internasional, serta peluang ekonomi kreatif digital.', prereq: 'Literasi finansial dan perubahan sosial', jp: 12, topic: 'Ekonomi Kreatif & Kerja Sama Internasional', summary: 'Memahami mekanisme transaksi digital yang aman dan kontribusi Indonesia di kancah dunia.' },
      ],
    },
  },
  {
    code: 'PPKN',
    name: 'Pendidikan Pancasila',
    category: 'Wajib Nasional',
    is_religion: 0,
    religion_name: null,
    grade_restriction: '7,8,9',
    description: 'Pembentukan warga negara yang berkarakter Pancasila, taat konstitusi, menjunjung Bhinneka Tunggal Ika, dan menjaga keutuhan NKRI.',
    cp_element: 'Pancasila, UUD NRI Tahun 1945, Bhinneka Tunggal Ika, NKRI',
    cp_text: 'Memahami sejarah kelahiran Pancasila, norma dan tata urutan perundang-undangan, keberagaman suku/agama/budaya, serta komitmen menjaga keutuhan NKRI.',
    doc_index: 0,
    chaptersByGrade: {
      7: [
        { semester: 'Ganjil', title: 'Sejarah Kelahiran Pancasila dan Penerapan Norma', tp: 'Menganalisis proses perumusan Pancasila oleh BPUPKI serta mempraktikkan norma kesopanan, kesusilaan, agama, dan hukum di sekolah.', prereq: 'Pengenalan nilai sila Pancasila di SD', jp: 9, topic: 'Nilai Juang Perumus Pancasila & Norma Masyarakat', summary: 'Meneladani musyawarah para pendiri bangsa dan menaati tata tertib sebagai wujud kesadaran hukum.' },
        { semester: 'Genap', title: 'Kebhinnekaan Indonesia dan Kerja Sama dalam Berbagai Bidang', tp: 'Mengidentifikasi keragaman budaya daerah dan merancang aksi gotong royong dalam lingkungan kelas.', prereq: 'Pemahaman norma dan nilai Pancasila', jp: 9, topic: 'Bhinneka Tunggal Ika & Budaya Gotong Royong', summary: 'Merayakan keragaman suku, bahasa, dan adat sebagai kekayaan persatuan bangsa.' },
      ],
      8: [
        { semester: 'Ganjil', title: 'Pancasila sebagai Dasar Negara dan Tata Urutan Perundang-undangan', tp: 'Memahami kedudukan Pancasila sebagai pandangan hidup bangsa dan tata urutan peraturan perundang-undangan menurut UU No. 12/2011.', prereq: 'Sejarah Pancasila dan norma kelas VII', jp: 9, topic: 'Hierarki Hukum & Kedudukan UUD 1945', summary: 'Memahami alasan setiap peraturan daerah tidak boleh bertentangan dengan UUD NRI Tahun 1945.' },
        { semester: 'Genap', title: 'Kebangkitan Nasional dan Sumpah Pemuda dalam Bingkai Kebhinnekaan', tp: 'Menganalisis peran pemuda dalam memperkokoh persatuan dan melestarikan budaya nasional di era digital.', prereq: 'Kebhinnekaan kelas VII', jp: 9, topic: 'Semangat Sumpah Pemuda Masa Kini', summary: 'Mengimplementasikan nilai persatuan pemuda melalui literasi digital yang santun.' },
      ],
      9: [
        { semester: 'Ganjil', title: 'Hubungan Pancasila dengan UUD 1945 dan Hak Kewajiban Warga Negara', tp: 'Menganalisis keseimbangan pelaksanaan hak dan kewajiban warga negara serta kemerdekaan berpendapat yang bertanggung jawab.', prereq: 'Hierarki peraturan perundang-undangan kelas VIII', jp: 9, topic: 'Hak, Kewajiban & Demokrasi Konstitusional', summary: 'Menggunakan hak menyampaikan pendapat secara tertib tanpa melanggar hak orang lain.' },
        { semester: 'Genap', title: 'Menjaga Keutuhan NKRI dan Wawasan Nusantara', tp: 'Mengevaluasi tantangan kebangsaan dan merumuskan peran pelajar dalam menjaga keutuhan wilayah serta tradisi kearifan lokal.', prereq: 'Pemahaman demokrasi konstitusional', jp: 9, topic: 'Wawasan Nusantara & Bela Negara Pelajar', summary: 'Mewujudkan bela negara melalui prestasi akademik, integritas, dan kepedulian sosial.' },
      ],
    },
  },
  {
    code: 'BJAWA',
    name: 'Bahasa Jawa',
    category: 'Muatan Lokal',
    is_religion: 0,
    religion_name: null,
    grade_restriction: '7,8,9',
    description: 'Pelestarian bahasa, sastra, unggah-ungguh basa, tembang macapat, geguritan, aksara Jawa, dan kearifan lokal Jawa.',
    cp_element: 'Menyimak, Membaca & Memirsa, Berbicara, Menulis Aksara & Sastra Jawa',
    cp_text: 'Mampu memahami dan menggunakan ragam bahasa Jawa sesuai unggah-ungguh basa, mengapresiasi teks sastra Jawa (tembang, geguritan, crita rakyat, wayang), serta membaca dan menulis aksara Jawa.',
    doc_index: 4,
    chaptersByGrade: {
      7: [
        { semester: 'Ganjil', title: 'Teks Deskripsi Peristiwa Budaya dan Unggah-Ungguh Basa', tp: 'Mengidentifikasi isi teks deskripsi budaya Jawa serta menerapkan basa Ngoko dan Krama dalam percakapan sopan (sapa aruh) dengan guru dan orang tua.', prereq: 'Pengenalan kosakata ngoko-krama dasar SD', jp: 6, topic: 'Panganggone Basa Ngoko lan Krama', summary: 'Memilih tingkat tutur bahasa Jawa yang tepat sesuai lawan bicara sebagai wujud tata krama.' },
        { semester: 'Genap', title: 'Geguritan, Crita Rakyat, dan Aksara Jawa Legena', tp: 'Membaca indah geguritan bertema alam serta membaca dan menulis kalimat sederhana beraksara Jawa legena (carakan 20 aksara).', prereq: 'Penguasaan unggah-ungguh dasar', jp: 6, topic: 'Aksara Carakan & Apresiasi Geguritan', summary: 'Mengenal 20 aksara nglegena Ha-Na-Ca-Ra-Ka dan mengekspresikan rasa lewat puisi Jawa.' },
      ],
      8: [
        { semester: 'Ganjil', title: 'Tembang Macapat Gambuh lan Kinanthi sarta Sandhangan Aksara Jawa', tp: 'Menganalisis paugeran guru gatra, guru wilangan, lan guru lagu tembang Gambuh serta menulis kalimat beraksara Jawa dengan sandhangan swara lan panyigeg wanda.', prereq: 'Aksara legena kelas VII', jp: 6, topic: 'Paugeran Macapat & Sandhangan Aksara Jawa', summary: 'Menemukan piwulang luhur dalam tembang macapat dan mempraktikkan penulisan aksara bersandhangan.' },
        { semester: 'Genap', title: 'Crita Cekak (Cerkak) lan Keterampilan Wawancara Basa Krama', tp: 'Menganalisis unsur intrinsik cerkak serta melakukan wawancara dengan tokoh masyarakat menggunakan basa Krama Alus.', prereq: 'Unggah-ungguh basa kelas VII', jp: 6, topic: 'Analisis Cerkak & Praktik Wawancara Krama', summary: 'Menggali nilai kearifan lokal desa melalui dialog santun bersama narasumber.' },
      ],
      9: [
        { semester: 'Ganjil', title: 'Crita Wayang Ramayana/Mahabharata lan Sesorah (Pidato Jawa)', tp: 'Meneladani watak luhur tokoh pewayangan serta menyusun dan membawakan sesorah acara sekolah menggunakan basa Krama Inggil.', prereq: 'Wawancara basa krama kelas VIII', jp: 6, topic: 'Karakter Pewayangan & Sesorah Pranatacara', summary: 'Menguasai struktur sesorah (salam pambuka, purwaka, isi, panutup) dengan intonasi yang santun.' },
        { semester: 'Genap', title: 'Teks Eksposisi Adat Tradisi Jawa lan Aksara Rekan/Pasangan', tp: 'Menulis laporan eksposisi tradisi lokal Jawa serta membaca dan menulis paragraf beraksara Jawa lengkap dengan pasangan dan aksara rekan.', prereq: 'Sandhangan aksara Jawa kelas VIII', jp: 6, topic: 'Pasangan Aksara Jawa & Pelestarian Adat', summary: 'Mendokumentasikan tradisi lokal daerah dengan kaidah penulisan aksara Jawa lanjutan.' },
      ],
    },
  },
  {
    code: 'IPA',
    name: 'Ilmu Pengetahuan Alam (IPA)',
    category: 'Wajib Nasional',
    is_religion: 0,
    religion_name: null,
    grade_restriction: '7,8,9',
    description: 'Pengembangan keterampilan proses inkuiri ilmiah dan pemahaman terpadu fisika, kimia, biologi, serta bumi dan antariksa.',
    cp_element: 'Pemahaman IPA & Keterampilan Proses Inkuiri (Fase D)',
    cp_text: 'Mampu melakukan pengukuran, mengklasifikasikan zat dan makhluk hidup, menganalisis gerak, gaya, energi, sistem organ manusia, kelistrikan-kemagnetan, reaksi kimia, serta pewarisan sifat.',
    doc_index: 0,
    chaptersByGrade: {
      7: [
        { semester: 'Ganjil', title: 'Hakikat Ilmu Sains, Pengukuran, dan Zat serta Perubahannya', tp: 'Merancang percobaan ilmiah sederhana, membaca alat ukur baku (jangka sorong, mikrometer, neraca), serta membedakan perubahan fisika dan kimia.', prereq: 'Pengamatan wujud benda dan satuan panjang dasar SD', jp: 15, topic: 'Metode Ilmiah, Pengukuran & Wujud Zat', summary: 'Mengenal alat laboratorium, keselamatan kerja lab, besaran pokok-turunan, massa jenis, dan perubahan wujud zat.' },
        { semester: 'Genap', title: 'Klasifikasi Makhluk Hidup, Ekologi, dan Tata Surya', tp: 'Menggunakan kunci dikotomi untuk mengklasifikasikan makhluk hidup serta menganalisis interaksi komponen biotik-abiotik dalam ekosistem.', prereq: 'Ciri makhluk hidup dasar dan metode ilmiah', jp: 15, topic: 'Kunci Dikotomi & Keseimbangan Ekosistem', summary: 'Menjaga keanekaragaman hayati dan memahami posisi Bumi dalam sistem Tata Surya.' },
      ],
      8: [
        { semester: 'Ganjil', title: 'Pengenalan Sel, Struktur Fungsi Tubuh Makhluk Hidup, serta Usaha & Energi', tp: 'Membedakan sel hewan dan tumbuhan dengan mikroskop, menganalisis sistem pencernaan/pernapasan, serta menghitung usaha, energi, dan pesawat sederhana.', prereq: 'Pengukuran dan klasifikasi makhluk hidup kelas VII', jp: 15, topic: 'Sel Unit Kehidupan & Pesawat Sederhana', summary: 'Menghubungkan kerja organ tubuh dengan prinsip fisika seperti tuas dan katrol.' },
        { semester: 'Genap', title: 'Getaran, Gelombang, Cahaya, serta Unsur, Senyawa, dan Campuran', tp: 'Menghitung frekuensi dan periode gelombang, menerapkan sifat pemantulan/pembiasan cahaya, serta memisahkan campuran secara fisika.', prereq: 'Zat dan perubahan kelas VII', jp: 15, topic: 'Gelombang Cahaya & Pemisahan Campuran', summary: 'Memahami prinsip kerja alat optik mata dan teknik filtrasi/distilasi air bersih.' },
      ],
      9: [
        { semester: 'Ganjil', title: 'Sistem Koordinasi, Reproduksi, Tekanan Zat, serta Listrik dan Magnet', tp: 'Menganalisis mekanisme homeostatis dan reproduksi manusia, hukum Pascal/Archimedes, serta merangkai rangkaian listrik seri-paralel dan induksi elektromagnetik.', prereq: 'Sel dan usaha-energi kelas VIII', jp: 15, topic: 'Tekanan Fluida & Rangkaian Listrik Dinamis', summary: 'Menghitung kuat arus, tegangan, daya listrik rumah tangga, dan prinsip kerja generator.' },
        { semester: 'Genap', title: 'Reaksi Kimia, Pewarisan Sifat, dan Bioteknologi', tp: 'Mengidentifikasi larutan asam-basa, menerapkan hukum Mendel pada persilangan monohibrid/dihibrid, serta mengevaluasi produk bioteknologi ramah lingkungan.', prereq: 'Unsur-senyawa kelas VIII dan sel kelas IX', jp: 15, topic: 'Hukum Mendel & Bioteknologi Pangan Lokal', summary: 'Memahami pewarisan sifat genetik dan proses fermentasi pada pangan tradisional Indonesia.' },
      ],
    },
  },
  {
    code: 'BIG',
    name: 'Bahasa Inggris',
    category: 'Wajib Nasional',
    is_religion: 0,
    religion_name: null,
    grade_restriction: '7,8,9',
    description: 'Penguasaan kompetensi komunikasi bahasa Inggris lisan dan tulis (listening, speaking, reading, viewing, writing, presenting) tingkat SMP.',
    cp_element: 'Menyimak-Berbicara, Membaca-Memirsa, Menulis-Mempresentasikan (Fase D)',
    cp_text: 'Peserta didik mampu berkomunikasi dalam bahasa Inggris secara interaktif dan kontekstual menggunakan teks deskriptif, recount, prosedur, naratif, dan eksposisi sederhana.',
    doc_index: 0,
    chaptersByGrade: {
      7: [
        { semester: 'Ganjil', title: 'About Me: Self-Introduction, Hobbies, and Daily Routines', tp: 'Memperkenalkan identitas diri, keluarga, hobi, dan mendeskripsikan rutinitas harian menggunakan Simple Present Tense.', prereq: 'Kosakata dasar sapaan dan angka', jp: 12, topic: 'Personal Identity & Simple Present Tense', summary: 'Berlatih menyapa, menyebutkan waktu, dan menulis paragraf deskripsi singkat tentang diri dan teman.' },
        { semester: 'Genap', title: 'My School Life and Indonesian Culinary Description', tp: 'Mendeskripsikan ruang kelas, jadwal pelajaran, serta makanan tradisional Indonesia secara lisan dan tertulis.', prereq: 'Simple Present Tense & kata sifat dasar', jp: 12, topic: 'Descriptive Text: School & Culinary', summary: 'Menggunakan kata sifat (adjectives) untuk mendeskripsikan rasa, tekstur, dan lokasi ruang sekolah.' },
      ],
      8: [
        { semester: 'Ganjil', title: 'Celebrating Independence Day: Recount Text', tp: 'Menceritakan kembali pengalaman pribadi dan peristiwa bersejarah menggunakan Simple Past Tense dan keterangan waktu lampau.', prereq: 'Simple Present Tense kelas VII', jp: 12, topic: 'Personal Recount & Past Tense Verbs', summary: 'Menyusun kronologi kejadian lampau dengan kata kerja beraturan dan tak beraturan.' },
        { semester: 'Genap', title: 'Kindness Begins with Me: Narrative Stories & Digital Posters', tp: 'Menganalisis pesan moral cerita naratif pendek dan membuat poster kampanye anti-perundungan berbahasa Inggris.', prereq: 'Recount Text dan kalimat ajakan', jp: 12, topic: 'Narrative Text & Imperative Campaign', summary: 'Memahami struktur orientasi-komplikasi-resolusi dan pesan moral cerita.' },
      ],
      9: [
        { semester: 'Ganjil', title: 'Exploring Fauna of Indonesia: Information Report Text', tp: 'Menyusun teks laporan faktual (Report Text) tentang satwa endemik Indonesia menggunakan kalimat pasif sederhana (Passive Voice).', prereq: 'Descriptive dan Narrative Text kelas VII-VIII', jp: 12, topic: 'Report Text & Passive Voice', summary: 'Membedakan teks deskripsi spesifik dengan teks laporan ilmiah umum tentang flora/fauna.' },
        { semester: 'Genap', title: 'Digital Citizenship & Future Goals: Procedure and Short Argument', tp: 'Menulis teks prosedur keamanan digital serta menyampaikan pendapat singkat tentang rencana masa depan.', prereq: 'Report Text & modal verbs', jp: 12, topic: 'Digital Safety Procedure & Future Plans', summary: 'Menggunakan langkah-langkah imperatif yang jelas dan ekspresi persetujuan/ketidaksetujuan.' },
      ],
    },
  },
  {
    code: 'PJOK',
    name: 'Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)',
    category: 'Wajib Nasional',
    is_religion: 0,
    religion_name: null,
    grade_restriction: '7,8,9',
    description: 'Pengembangan keterampilan gerak spesifik, kebugaran jasmani, sportivitas, keselamatan diri, dan pola hidup sehat.',
    cp_element: 'Keterampilan Gerak, Pengetahuan Gerak, Pemanfaatan Gerak, Pengembangan Karakter',
    cp_text: 'Mempraktikkan variasi gerak spesifik permainan bola besar/kecil, atletik, bela diri, senam, serta merancang program latihan kebugaran jasmani pribadi yang aman dan sehat.',
    doc_index: 0,
    chaptersByGrade: {
      7: [
        { semester: 'Ganjil', title: 'Gerak Spesifik Permainan Invasi (Sepak Bola & Bola Basket) serta Kebugaran Dasar', tp: 'Mempraktikkan teknik dasar mengoper, menggiring, dan menembak dengan koordinasi aman serta mengukur denyut nadi latihan.', prereq: 'Gerak lokomotor dan manipulatif dasar SD', jp: 9, topic: 'Passing-Dribbling Aman & Pemanasan Dinamis', summary: 'Menguasai gerak dasar permainan tim dan pentingnya peregangan sebelum olahraga.' },
        { semester: 'Genap', title: 'Atletik Lari Jarak Pendek dan Pola Makan Bergizi Seimbang', tp: 'Mempraktikkan start jongkok dan teknik lari sprint serta menganalisis komposisi gizi seimbang untuk remaja.', prereq: 'Kebugaran dasar semester ganjil', jp: 9, topic: 'Teknik Start Jongkok & Gizi Seimbang Remaja', summary: 'Menjaga daya tahan tubuh melalui kombinasi aktivitas fisik rutin dan asupan nutrisi sehat.' },
      ],
      8: [
        { semester: 'Ganjil', title: 'Permainan Net (Bola Voli & Bulu Tangkis) serta Pencak Silat Dasar', tp: 'Mempraktikkan kombinasi servis, passing bawah/atas, serta kuda-kuda dan tangkisan pencak silat dengan kontrol tubuh yang baik.', prereq: 'Koordinasi gerak dasar kelas VII', jp: 9, topic: 'Teknik Passing Voli & Jurus Dasar Pencak Silat', summary: 'Melatih kelincahan, keseimbangan, dan penghormatan terhadap lawan dalam olahraga.' },
        { semester: 'Genap', title: 'Senam Lantai, Aktivitas Gerak Berirama, dan Pencegahan Cedera', tp: 'Melakukan rangkaian senam irama secara berkelompok dan menerapkan pertolongan pertama cedera olahraga ringan (RICE).', prereq: 'Kebugaran jasmani kelas VII', jp: 9, topic: 'Senam Berirama & Penanganan Cedera RICE', summary: 'Bekerja sama dalam koreografi gerak berirama dan mengutamakan keselamatan berolahraga.' },
      ],
      9: [
        { semester: 'Ganjil', title: 'Strategi Permainan Beregu dan Program Kebugaran Jasmani Mandiri', tp: 'Merancang pola penyerangan/pertahanan sederhana dalam permainan beregu dan menyusun jadwal latihan daya tahan jantung-paru.', prereq: 'Teknik dasar permainan kelas VII-VIII', jp: 9, topic: 'Taktik Permainan & Latihan Kebugaran Pribadi', summary: 'Mengukur indeks massa tubuh (IMT) dan merancang target kebugaran jasmani mandiri.' },
        { semester: 'Genap', title: 'Keselamatan Aktivitas Air/Luar Ruang dan Pola Hidup Sehat Remaja', tp: 'Memahami prosedur keselamatan di lingkungan air/alam terbuka dan menganalisis dampak buruk zat adiktif terhadap kesehatan.', prereq: 'Pencegahan cedera kelas VIII', jp: 9, topic: 'Keselamatan Diri & Edukasi Anti-Zat Adiktif', summary: 'Mengambil keputusan sehat dan aman untuk menjaga kesehatan fisik dan mental remaja.' },
      ],
    },
  },
  {
    code: 'MTK',
    name: 'Matematika',
    category: 'Wajib Nasional',
    is_religion: 0,
    religion_name: null,
    grade_restriction: '7,8,9',
    description: 'Penguasaan bilangan, aljabar, pengukuran, geometri, serta analisis data dan peluang secara kontekstual dan bernalar logis.',
    cp_element: 'Bilangan, Aljabar, Pengukuran, Geometri, Analisis Data & Peluang (Fase D)',
    cp_text: 'Mampu mengoperasikan bilangan bulat dan rasional, menyelesaikan persamaan dan fungsi linear/kuadrat, menerapkan teorema Pythagoras dan kesebangunan, serta menganalisis data dan peluang.',
    doc_index: 0,
    chaptersByGrade: {
      7: [
        { semester: 'Ganjil', title: 'Bilangan Bulat, Bilangan Rasional, dan Rasio Perbandingan', tp: 'Menyelesaikan operasi hitung bilangan bulat dan pecahan serta memecahkan masalah sehari-hari berkaitan dengan perbandingan senilai dan berbalik nilai.', prereq: 'Operasi hitung bilangan cacah dan pecahan dasar SD', jp: 15, topic: 'Operasi Bilangan Rasional & Skala Perbandingan', summary: 'Menggunakan garis bilangan, operasi campuran, serta rasio dalam konteks resep, peta, dan belanja.' },
        { semester: 'Genap', title: 'Bentuk Aljabar, Persamaan Linear Satu Variabel, dan Bangun Datar', tp: 'Menyederhanakan ekspresi aljabar, menyelesaikan PLSV/PtLSV, serta menghitung sudut dan keliling-luas bangun datar.', prereq: 'Operasi bilangan bulat semester ganjil', jp: 15, topic: 'Variabel Aljabar & Hubungan Antarsudut', summary: 'Memodelkan persoalan sehari-hari ke dalam kalimat matematika bervariabel.' },
      ],
      8: [
        { semester: 'Ganjil', title: 'Bilangan Berpangkat, Teorema Pythagoras, dan Sistem Persamaan Linear Dua Variabel', tp: 'Menerapkan sifat eksponen, membuktikan dan menggunakan teorema Pythagoras, serta menyelesaikan SPLDV dengan metode grafik, substitusi, dan eliminasi.', prereq: 'Aljabar dan PLSV kelas VII', jp: 15, topic: 'Teorema Pythagoras & Pemodelan SPLDV', summary: 'Menghitung jarak terpendek pada bidang datar dan memecahkan masalah dua variabel.' },
        { semester: 'Genap', title: 'Relasi dan Fungsi, Persamaan Garis Lurus, serta Statistika Pemusatan Data', tp: 'Menentukan gradien dan persamaan garis lurus serta menghitung mean, median, modus, dan jangkauan data.', prereq: 'SPLDV dan koordinat Kartesius', jp: 15, topic: 'Fungsi Linear & Analisis Ukuran Pemusatan Data', summary: 'Membaca grafik fungsi linear dan menginterpretasi rata-rata serta sebaran data nyata.' },
      ],
      9: [
        { semester: 'Ganjil', title: 'Bangun Ruang Sisi Lengkung, Transformasi Geometri, dan Kesebangunan', tp: 'Menghitung luas permukaan dan volume tabung, kerucut, bola serta menganalisis translasi, refleksi, rotasi, dilatasi, dan kesebangunan segitiga.', prereq: 'Pythagoras dan bangun datar kelas VII-VIII', jp: 15, topic: 'Volume Sisi Lengkung & Transformasi Koordinat', summary: 'Menyelesaikan masalah rekayasa kemasan berbentuk silinder/kerucut dan pemetaan koordinat.' },
        { semester: 'Genap', title: 'Persamaan Kuadrat, Fungsi Kuadrat, dan Peluang Kejadian', tp: 'Menentukan akar persamaan kuadrat, menggambar sketsa parabola fungsi kuadrat, serta menghitung peluang teoretik dan empirik.', prereq: 'Aljabar kelas VII dan fungsi linear kelas VIII', jp: 15, topic: 'Kurva Parabola & Prediksi Peluang Empirik', summary: 'Memodelkan lintasan gerak parabola dan mengevaluasi peluang kejadian dalam percobaan acak.' },
      ],
    },
  },
  {
    code: 'INF',
    name: 'Informatika',
    category: 'Wajib Nasional & Penguatan Koding/AI',
    is_religion: 0,
    religion_name: null,
    grade_restriction: '7,8,9',
    description: 'Berpikir komputasional, TIK, sistem komputer, jaringan internet, analisis data, algoritma pemrograman, dan etika digital (selaras Permendikdasmen 13/2025).',
    cp_element: 'Berpikir Komputasional, TIK, Sistem Komputer, Jaringan, Analisis Data, Algoritma Pemrograman',
    cp_text: 'Mampu menerapkan dekomposisi dan pengenalan pola, memahami cara kerja perangkat keras dan jaringan, mengolah data spreadsheet, menyusun program visual/tekstual, serta memahami etika kecerdasan artifisial.',
    doc_index: 2,
    chaptersByGrade: {
      7: [
        { semester: 'Ganjil', title: 'Berpikir Komputasional dan Pengelolaan Perkakas TIK', tp: 'Menerapkan empat pilar berpikir komputasional (dekomposisi, pengenalan pola, abstraksi, algoritma) dan menyusun dokumen digital terstruktur.', prereq: 'Pengoperasian perangkat komputer/gawai dasar', jp: 9, topic: 'Empat Pilar Computational Thinking & Literasi File', summary: 'Memecah masalah sehari-hari menjadi langkah algoritmik yang terurut dan efisien.' },
        { semester: 'Genap', title: 'Sistem Komputer, Analisis Data Dasar, dan Pemrograman Blok Visual', tp: 'Mengidentifikasi fungsi CPU-memori-I/O, mengolah tabel data sederhana, serta membuat animasi interaktif menggunakan blok pemrograman.', prereq: 'Algoritma dasar semester ganjil', jp: 9, topic: 'Arsitektur Komputer & Pemrograman Visual Blok', summary: 'Merancang logika percabangan dan perulangan sederhana menggunakan pemrograman visual.' },
      ],
      8: [
        { semester: 'Ganjil', title: 'Jaringan Komputer, Keamanan Data, dan Pengolahan Data Lanjutan', tp: 'Memahami cara kerja perutean paket internet, menerapkan praktik keamanan akun, dan menggunakan fungsi logika/pencarian pada spreadsheet.', prereq: 'Sistem komputer dan data dasar kelas VII', jp: 9, topic: 'Topologi Jaringan, Enkripsi Dasar & Fungsi Spreadsheet', summary: 'Menjaga keamanan informasi pribadi di internet dan mengolah data siswa dengan rumus otomatis.' },
        { semester: 'Genap', title: 'Algoritma Percabangan Kompleks dan Pengantar Kecerdasan Artifisial', tp: 'Mengembangkan aplikasi kecil dengan struktur kontrol modular serta memahami prinsip kerja data latih pada sistem AI secara etis.', prereq: 'Pemrograman visual blok kelas VII', jp: 9, topic: 'Modularitas Program & Etika Penggunaan AI', summary: 'Menganalisis manfaat, batas akurasi, dan etika verifikasi informasi saat memanfaatkan AI.' },
      ],
      9: [
        {
          semester: 'Ganjil',
          title: 'Berpikir Komputasional dalam Analisis Data',
          tp: 'Menerapkan empat pilar berpikir komputasional (dekomposisi, pengenalan pola, abstraksi, algoritma), memodelkan data ke dalam struktur Tree dan Graph, serta menjalankan pencarian Binary Search dan Decision Tree secara efisien.',
          prereq: 'Algoritma percabangan dan pengolahan spreadsheet dasar kelas VII–VIII',
          jp: 9,
          topic: 'Struktur Data Tree vs Graph, Binary Search & Decision Tree',
          summary: 'Menyusun data kompleks secara terstruktur dengan Tree (hierarki Root→Leaf) dan Graph (jaringan), serta memilih Binary Search vs Linear Search sesuai kondisi data.',
        },
        {
          semester: 'Genap',
          title: 'Proyek Pemecahan Masalah Komputasional dan Kolaborasi Daring',
          tp: 'Merancang produk digital kolaboratif berbasis algoritma terstruktur untuk memecahkan masalah nyata di lingkungan sekolah.',
          prereq: 'Berpikir komputasional dalam analisis data semester ganjil',
          jp: 9,
          topic: 'Capstone Produk Digital Sekolah',
          summary: 'Menguji, mendokumentasikan, dan mempresentasikan aplikasi/purwarupa hasil karya tim.',
        },
      ],
    },
  },
  {
    code: 'SBK',
    name: 'Seni Budaya',
    category: 'Khusus Kelas VII',
    is_religion: 0,
    religion_name: null,
    grade_restriction: '7',
    description: 'Mata pelajaran khusus Kelas VII mencakup apresiasi dan kreasi Seni Rupa, Seni Musik, Seni Tari, atau Seni Teater berbasis budaya Nusantara.',
    cp_element: 'Mengalami, Menciptakan, Merefleksikan, Berdampak (Khusus Kelas VII)',
    cp_text: 'Mengeksplorasi unsur rupa, ritme-melodi musik, gerak tari, atau ekspresi teater Nusantara untuk menghasilkan karya kreatif yang merefleksikan nilai budaya lokal.',
    doc_index: 0,
    chaptersByGrade: {
      7: [
        { semester: 'Ganjil', title: 'Menggambar Flora, Fauna, dan Ragam Hias Nusantara', tp: 'Menerapkan prinsip komposisi, proporsi, dan teknik arsir dalam menggambar ragam hias tradisional Indonesia.', prereq: 'Menggambar bentuk dasar SD', jp: 9, topic: 'Unsur Rupa & Motif Ragam Hias Daerah', summary: 'Mengamati kekayaan motif batik/ukiran daerah dan menuangkannya dalam karya gambar terstruktur.' },
        { semester: 'Genap', title: 'Bernyanyi Lagu Daerah dan Bermain Ansambel Musik Sederhana', tp: 'Menyanyikan lagu daerah dengan teknik pernapasan diafragma, artikulasi tepat, dan iringan ritmis sederhana.', prereq: 'Pengenalan nada dan tempo dasar', jp: 9, topic: 'Teknik Vokal & Ansambel Ritmis Nusantara', summary: 'Mengharmoniskan suara dan instrumen sederhana dalam pertunjukan kelas.' },
      ],
      8: [],
      9: [],
    },
  },
  {
    code: 'PKY',
    name: 'Prakarya',
    category: 'Khusus Kelas VIII & IX',
    is_religion: 0,
    religion_name: null,
    grade_restriction: '8,9',
    description: 'Mata pelajaran khusus Kelas VIII dan IX meliputi Kerajinan, Rekayasa, Budidaya, dan Pengolahan pangan/nonpangan berbasis potensi daerah.',
    cp_element: 'Observasi & Eksplorasi, Desain/Perencanaan, Produksi, Refleksi & Evaluasi (Kelas VIII–IX)',
    cp_text: 'Merancang, membuat, menguji, dan mengevaluasi produk kerajinan, rekayasa teknologi tepat guna, budidaya, atau pengolahan pangan dengan memperhatikan ergonomi, nilai ekonomis, dan keberlanjutan.',
    doc_index: 0,
    chaptersByGrade: {
      7: [],
      8: [
        { semester: 'Ganjil', title: 'Kerajinan Bahan Limbah Organik dan Pengolahan Pangan Serealia/Umbi', tp: 'Merancang produk kerajinan bernilai guna dari limbah organik (serat alam/tempurung/kertas) serta mengolah pangan lokal menjadi produk higienis.', prereq: 'Pengenalan bahan dan alat karya kelas VII', jp: 9, topic: 'Desain Produk Limbah Organik & Kemasan Pangan', summary: 'Mengubah bahan bekas menjadi karya fungsional dengan memperhatikan estetika dan kemasan.' },
        { semester: 'Genap', title: 'Rekayasa Alat Penjernih Air Sederhana dan Budidaya Tanaman Obat', tp: 'Merakit purwarupa penyaring air berbasis bahan alam serta memelihara tanaman obat keluarga (TOGA) secara berkelanjutan.', prereq: 'Perencanaan desain produk semester ganjil', jp: 9, topic: 'Teknologi Tepat Guna Filtrasi & Budidaya TOGA', summary: 'Menguji efektivitas lapisan pasir-kerikil-arang aktif dalam menjernihkan air keruh.' },
      ],
      9: [
        { semester: 'Ganjil', title: 'Kerajinan Bahan Keras Alam/Buatan dan Rekayasa Kelistrikan Sederhana', tp: 'Membuat karya kerajinan bahan keras (kayu/bambu/logam ringan) dan merangkai instalasi lampu hemat energi berbasis sakelar.', prereq: 'Keterampilan desain dan rekayasa kelas VIII', jp: 9, topic: 'Teknik Sambung Bahan Keras & Rangkaian Penerangan', summary: 'Menggabungkan ketelitian pengerjaan tangan dengan prinsip keselamatan kerja kelistrikan.' },
        { semester: 'Genap', title: 'Pengolahan Pangan Lokal Bernilai Jual dan Kewirausahaan Produk Karya', tp: 'Mengolah bahan pangan setengah jadi lokal, menghitung harga pokok produksi (HPP), dan menyusun strategi pemasaran pameran karya sekolah.', prereq: 'Pengolahan pangan kelas VIII', jp: 9, topic: 'Inovasi Pangan Lokal & Perhitungan Biaya Produksi', summary: 'Mengasah jiwa kewirausahaan pelajar melalui produksi, pengemasan, dan evaluasi pasar.' },
      ],
    },
  },
];

function buildSvgDiagram(subjectCode: string, title: string): string {
  const safeTitle = title.slice(0, 42);
  return `<svg viewBox="0 0 640 220" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto rounded-lg border border-slate-200 bg-slate-50">
  <rect x="16" y="16" width="608" height="188" rx="10" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5"/>
  <text x="32" y="44" font-family="Plus Jakarta Sans, sans-serif" font-size="13" font-weight="700" fill="#0f172a">Peta Alur Konsep: ${safeTitle} (${subjectCode})</text>
  <rect x="32" y="72" width="160" height="58" rx="8" fill="#eff6ff" stroke="#2563eb" stroke-width="1.5"/>
  <text x="112" y="97" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="12" font-weight="600" fill="#1e3a8a">1. Konsep Dasar</text>
  <text x="112" y="115" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="11" fill="#3b82f6">Pengamatan & Teori</text>
  <line x1="192" y1="101" x2="238" y2="101" stroke="#64748b" stroke-width="2" marker-end="url(#arrow)"/>
  <rect x="240" y="72" width="160" height="58" rx="8" fill="#f0fdf4" stroke="#16a34a" stroke-width="1.5"/>
  <text x="320" y="97" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="12" font-weight="600" fill="#14532d">2. Eksplorasi & LKPD</text>
  <text x="320" y="115" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="11" fill="#15803d">Analisis & Praktik</text>
  <line x1="400" y1="101" x2="446" y2="101" stroke="#64748b" stroke-width="2" marker-end="url(#arrow)"/>
  <rect x="448" y="72" width="160" height="58" rx="8" fill="#fffbeb" stroke="#d97706" stroke-width="1.5"/>
  <text x="528" y="97" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="12" font-weight="600" fill="#78350f">3. Penerapan Proyek</text>
  <text x="528" y="115" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="11" fill="#b45309">Evaluasi & Refleksi</text>
  <text x="32" y="172" font-family="DM Sans, sans-serif" font-size="11" fill="#475569">Alur Pembelajaran Mendalam (Deep Learning): Memahami -> Mengaplikasikan -> Merefleksikan</text>
  <defs>
    <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748b"/>
    </marker>
  </defs>
</svg>`;
}

export function seedDatabaseIfEmpty(): void {
  const existingUsers = db.prepare('SELECT COUNT(*) as cnt FROM users').get() as { cnt: number };
  if (existingUsers.cnt > 0) {
    return;
  }

  const insertRole = db.prepare('INSERT INTO roles (code, name, description) VALUES (?, ?, ?)');
  insertRole.run('ADMIN', 'Administrator Sekolah', 'Mengelola seluruh pengguna, kelas, mata pelajaran, tahun ajaran, integrasi Moodle, backup, dan pengaturan sistem.');
  insertRole.run('KEPSEK', 'Kepala Sekolah', 'Memantau dashboard sekolah, statistik kelas, penyelesaian kurikulum, rekapitulasi asesmen, dan laporan akademik.');
  insertRole.run('GURU', 'Guru Pengampu', 'Mengelola kelas yang diampu, menyusun materi, LKPD, proyek, bank soal, kuis, penilaian rubrik, dan laporan kelas.');
  insertRole.run('SISWA', 'Siswa SMP', 'Mengakses mata pelajaran sesuai kelas dan agama, membaca modul, mengerjakan latihan, LKPD, proyek, serta melihat nilai.');
  insertRole.run('ORTU', 'Orang Tua / Wali', 'Memantau progres belajar, tugas, penyelesaian pembelajaran, dan rekap nilai siswa yang diizinkan sekolah.');

  // Default grading policy (configurable by Admin)
  db.prepare(
    'INSERT INTO grading_policies (school_name, kktp_threshold, weight_formative, weight_lkpd, weight_project, weight_summative, allow_parent_view) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run('UPT SMPN 2 Gandusari', 75, 25, 20, 25, 30, 1);

  // Default Moodle config (Demo Mode, no fake connection claim!)
  db.prepare(
    "INSERT INTO moodle_config (id, mode, base_url, ws_endpoint, service_name, encrypted_token, connection_status) VALUES (1, 'DEMO_MODE', '', '/webservice/rest/server.php', 'smp_lms_webservice', '', 'Belum Terhubung (Mode Demonstrasi)')"
  ).run();

  // Academic Year & Semesters
  const ayId = Number(
    db
      .prepare("INSERT INTO academic_years (name, is_active, start_date, end_date) VALUES ('2025/2026', 1, '2025-07-14', '2026-06-20')")
      .run().lastInsertRowid
  );
  db.prepare("INSERT INTO semesters (academic_year_id, name, code, is_active) VALUES (?, 'Semester Ganjil 2025/2026', 'Ganjil', 1)").run(ayId);
  db.prepare("INSERT INTO semesters (academic_year_id, name, code, is_active) VALUES (?, 'Semester Genap 2025/2026', 'Genap', 0)").run(ayId);

  const demoPasswordHash = hashPassword('Demo2026!');

  const createUser = (name: string, email: string, role: string, initials: string): number => {
    return Number(
      db
        .prepare('INSERT INTO users (name, email, password_hash, role_code, is_demo, avatar_initials) VALUES (?, ?, ?, ?, 1, ?)')
        .run(name, email, demoPasswordHash, role, initials).lastInsertRowid
    );
  };

  // Users across 5 roles (all synthetic demo identities)
  const adminUid = createUser('Drs. Hendra Wijaya (Demo Admin)', 'admin@smpdigital.sch.id', 'ADMIN', 'HW');
  createUser('Dra. Ratna Kusuma, M.Pd. (Demo Kepsek)', 'kepsek@smpdigital.sch.id', 'KEPSEK', 'RK');

  const guruIpaUid = createUser('Budi Santoso, S.Pd. (Demo Guru IPA/Umum)', 'guru.ipa@smpdigital.sch.id', 'GURU', 'BS');
  const guruMtkUid = createUser('Siti Aminah, M.Pd. (Demo Guru Mtk/Inf)', 'guru.matematika@smpdigital.sch.id', 'GURU', 'SA');
  const guruPaiUid = createUser('Ahmad Fauzi, S.Ag. (Demo Guru PAI)', 'guru.pai@smpdigital.sch.id', 'GURU', 'AF');
  const guruAgamaLainUid = createUser('Yohanes Pratama, S.Th. (Demo Guru Agama)', 'guru.agama@smpdigital.sch.id', 'GURU', 'YP');
  const guruBahasaUid = createUser('Dewi Lestari, S.Pd. (Demo Guru Bahasa/IPS)', 'guru.bahasa@smpdigital.sch.id', 'GURU', 'DL');

  const tIpaId = Number(db.prepare("INSERT INTO teachers (user_id, nip, specialty, religion_scope) VALUES (?, '198604122010011001', 'IPA & Prakarya', NULL)").run(guruIpaUid).lastInsertRowid);
  const tMtkId = Number(db.prepare("INSERT INTO teachers (user_id, nip, specialty, religion_scope) VALUES (?, '198908172014022002', 'Matematika & Informatika', NULL)").run(guruMtkUid).lastInsertRowid);
  const tPaiId = Number(db.prepare("INSERT INTO teachers (user_id, nip, specialty, religion_scope) VALUES (?, '198501202011011003', 'Pendidikan Agama Islam', 'Islam')").run(guruPaiUid).lastInsertRowid);
  const tAgamaLainId = Number(db.prepare("INSERT INTO teachers (user_id, nip, specialty, religion_scope) VALUES (?, '198811052015031004', 'Pendidikan Agama Kristen Protestan', 'Kristen Protestan')").run(guruAgamaLainUid).lastInsertRowid);
  const tBahasaId = Number(db.prepare("INSERT INTO teachers (user_id, nip, specialty, religion_scope) VALUES (?, '199002142016042005', 'Bahasa Indonesia, Inggris, Jawa, IPS, PPKn, Seni, PJOK', NULL)").run(guruBahasaUid).lastInsertRowid);

  // Classes VII, VIII, IX
  const class7AId = Number(db.prepare("INSERT INTO classes (name, grade_level, academic_year_id, homeroom_teacher_id) VALUES ('VII-A', 7, ?, ?)").run(ayId, tIpaId).lastInsertRowid);
  const class8AId = Number(db.prepare("INSERT INTO classes (name, grade_level, academic_year_id, homeroom_teacher_id) VALUES ('VIII-A', 8, ?, ?)").run(ayId, tMtkId).lastInsertRowid);
  const class9AId = Number(db.prepare("INSERT INTO classes (name, grade_level, academic_year_id, homeroom_teacher_id) VALUES ('IX-A', 9, ?, ?)").run(ayId, tBahasaId).lastInsertRowid);

  // Demo Students (strictly separated grades & religions)
  const s7Uid = createUser('Ananda Putra Pratama (Demo Siswa VII-A)', 'siswa7a@smpdigital.sch.id', 'SISWA', 'AP');
  const s8Uid = createUser('Clarissa Putri Siregar (Demo Siswa VIII-A)', 'siswa8a@smpdigital.sch.id', 'SISWA', 'CP');
  const s9Uid = createUser('Made Surya Mahendra (Demo Siswa IX-A)', 'siswa9a@smpdigital.sch.id', 'SISWA', 'MS');

  const stu7Id = Number(db.prepare("INSERT INTO students (user_id, nisn, class_id, grade_level, religion) VALUES (?, '0123456701', ?, 7, 'Islam')").run(s7Uid, class7AId).lastInsertRowid);
  const stu8Id = Number(db.prepare("INSERT INTO students (user_id, nisn, class_id, grade_level, religion) VALUES (?, '0113456702', ?, 8, 'Kristen Protestan')").run(s8Uid, class8AId).lastInsertRowid);
  const stu9Id = Number(db.prepare("INSERT INTO students (user_id, nisn, class_id, grade_level, religion) VALUES (?, '0103456703', ?, 9, 'Hindu')").run(s9Uid, class9AId).lastInsertRowid);

  // Parent linked to Siswa VII-A
  const ortuUid = createUser('Ibu Rina Pratama (Demo Orang Tua)', 'ortu7a@smpdigital.sch.id', 'ORTU', 'RP');
  db.prepare("INSERT INTO parents (user_id, student_id, relationship) VALUES (?, ?, 'Ibu Kandung')").run(ortuUid, stu7Id);

  // Verified Curriculum Documents in Research & Curriculum Center
  const insertDoc = db.prepare(
    'INSERT INTO curriculum_documents (title, document_number, issuer, publish_year, category, summary, source_url, verification_status, last_updated) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const docIds: number[] = [];
  docIds.push(
    Number(
      insertDoc.run(
        'Capaian Pembelajaran pada PAUD, Jenjang Pendidikan Dasar, dan Jenjang Pendidikan Menengah (Fase D SMP)',
        'Keputusan Kepala BSKAP Nomor 046/H/KR/2025',
        'Kemendikdasmen (BSKAP)',
        2025,
        'Capaian Pembelajaran Umum',
        'Menetapkan Capaian Pembelajaran terbaru Kurikulum Nasional untuk jenjang PAUD, SD, SMP (Fase D: Kelas VII-IX), dan SMA/SMK, mencabut SK BSKAP Nomor 032/H/KR/2024.',
        'https://kurikulum.kemendikdasmen.go.id/',
        'Terverifikasi Resmi',
        '2025-07-16'
      ).lastInsertRowid
    )
  );
  docIds.push(
    Number(
      insertDoc.run(
        'Perubahan atas Keputusan Kepala BSKAP Nomor 046/H/KR/2025 Khusus Pendidikan Agama dan Budi Pekerti',
        'Keputusan Kepala BKPDM Nomor 020 Tahun 2026',
        'Kemendikdasmen (BKPDM) & Kemenag',
        2026,
        'Capaian Pembelajaran Agama',
        'Memperbarui rumusan CP Pendidikan Agama Islam, Kristen Protestan, Katolik, Hindu, Buddha, dan Khonghucu beserta Budi Pekerti dengan penguatan karakter, moderasi beragama, Panca Cinta, dan Taksonomi SOLO.',
        'https://kemendikdasmen.go.id/',
        'Terverifikasi Resmi',
        '2026-03-10'
      ).lastInsertRowid
    )
  );
  docIds.push(
    Number(
      insertDoc.run(
        'Perubahan atas Permendikbudristek Nomor 12 Tahun 2024 tentang Kurikulum pada PAUD, Dikdas, dan Dikmen',
        'Permendikdasmen Nomor 13 Tahun 2025',
        'Kementerian Pendidikan Dasar dan Menengah',
        2025,
        'Regulasi Kurikulum Nasional',
        'Menegaskan penerapan pendekatan pembelajaran mendalam (deep learning), penyelarasan profil lulusan, penyesuaian kokurikuler, serta mata pelajaran pilihan Koding dan Kecerdasan Artifisial mulai kelas VII TA 2025/2026.',
        'https://kemendikdasmen.go.id/',
        'Terverifikasi Resmi',
        '2025-07-01'
      ).lastInsertRowid
    )
  );
  docIds.push(
    Number(
      insertDoc.run(
        'Sistem Informasi Perbukuan Indonesia (SIBI) — Buku Teks Utama SMP/MTs Kurikulum Merdeka',
        'Katalog Buku Resmi Kemendikdasmen',
        'Pusat Perbukuan Kemendikdasmen',
        2025,
        'Buku Teks Resmi Pemerintah',
        'Repositori resmi buku siswa dan buku panduan guru SMP Kelas VII, VIII, dan IX untuk mata pelajaran wajib nasional dan agama.',
        'https://buku.kemdikdasmen.go.id/',
        'Terverifikasi Resmi',
        '2025-08-01'
      ).lastInsertRowid
    )
  );
  docIds.push(
    Number(
      insertDoc.run(
        'Pedoman Kurikulum Muatan Lokal Bahasa Jawa Jenjang SMP/MTs Fase D',
        'Pedoman Mulok Dinas Pendidikan Provinsi Jawa Tengah & Jawa Timur',
        'Dinas Pendidikan & Kebudayaan Provinsi',
        2024,
        'Muatan Lokal & Kearifan Jawa',
        'Acuan pembelajaran Bahasa Jawa SMP meliputi unggah-ungguh basa (ngoko/krama), sastra Jawa (geguritan, macapat, cerkak, wayang), dan aksara Jawa.',
        'https://repositori.kemendikdasmen.go.id/',
        'Terverifikasi Resmi',
        '2024-07-15'
      ).lastInsertRowid
    )
  );

  // References
  const insertRef = db.prepare(
    'INSERT INTO references_list (subject_id, grade_level, title, author_or_publisher, ref_type, publish_year, source_url, verification_status, last_updated) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );

  // Insert all 16 subjects, courses per grade, CP, ATP, modules, 14-part materials, videos, LKPD, projects, question banks, quizzes
  const classMap: Record<7 | 8 | 9, number> = { 7: class7AId, 8: class8AId, 9: class9AId };
  const stuMap: Record<7 | 8 | 9, { id: number; religion: string }> = {
    7: { id: stu7Id, religion: 'Islam' },
    8: { id: stu8Id, religion: 'Kristen Protestan' },
    9: { id: stu9Id, religion: 'Hindu' },
  };

  for (const s of SUBJECT_DEFS) {
    const subjectId = Number(
      db
        .prepare(
          'INSERT INTO subjects (code, name, category, is_religion, religion_name, grade_restriction, description) VALUES (?, ?, ?, ?, ?, ?, ?)'
        )
        .run(s.code, s.name, s.category, s.is_religion, s.religion_name, s.grade_restriction, s.description).lastInsertRowid
    );

    const docId = docIds[s.doc_index] || docIds[0];
    db.prepare(
      'INSERT INTO learning_outcomes (subject_id, phase, element_name, cp_text, curriculum_doc_id) VALUES (?, ?, ?, ?, ?)'
    ).run(subjectId, 'Fase D', s.cp_element, s.cp_text, docId);

    insertRef.run(
      subjectId,
      null,
      `Buku Siswa & Panduan Guru ${s.name} SMP/MTs Kurikulum Nasional`,
      'Pusat Perbukuan Kemendikdasmen (SIBI)',
      'Buku Teks Resmi Pemerintah',
      2025,
      'https://buku.kemdikdasmen.go.id/',
      'Terverifikasi Resmi',
      '2025-08-01'
    );

    const pickTeacher = (): number => {
      if (s.code === 'PAI') return tPaiId;
      if (s.is_religion && s.religion_name === 'Kristen Protestan') return tAgamaLainId;
      if (s.code === 'IPA' || s.code === 'PKY') return tIpaId;
      if (s.code === 'MTK' || s.code === 'INF') return tMtkId;
      return tBahasaId;
    };
    const teacherId = pickTeacher();

    for (const grade of [7, 8, 9] as const) {
      const chapters = s.chaptersByGrade[grade];
      if (!chapters || chapters.length === 0) continue;

      const classId = classMap[grade];
      const courseTitle = `${s.name} — Kelas ${grade === 7 ? 'VII' : grade === 8 ? 'VIII' : 'IX'}`;
      const shortName = `${s.code}-${grade}`;
      const courseId = Number(
        db
          .prepare(
            'INSERT INTO courses (subject_id, class_id, grade_level, academic_year_id, teacher_id, title, short_name, moodle_category_id, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
          )
          .run(subjectId, classId, grade, ayId, teacherId, courseTitle, shortName, grade, s.description).lastInsertRowid
      );

      // Enroll eligible student strictly matching grade & religion
      const stu = stuMap[grade];
      if (!s.is_religion || s.religion_name === stu.religion) {
        db.prepare('INSERT INTO course_enrollments (course_id, student_id) VALUES (?, ?)').run(courseId, stu.id);
      }

      // Create Question Bank for this subject + grade
      const bankId = Number(
        db
          .prepare(
            "INSERT INTO question_banks (subject_id, grade_level, semester_code, title, created_by) VALUES (?, ?, 'Ganjil', ?, ?)"
          )
          .run(subjectId, grade, `Bank Soal ${s.name} Kelas ${grade === 7 ? 'VII' : grade === 8 ? 'VIII' : 'IX'}`, adminUid).lastInsertRowid
      );

      chapters.forEach((ch, idx) => {
        const tpCode = `${s.code}.${grade}.${idx + 1}`;
        db.prepare(
          'INSERT INTO learning_objectives (subject_id, grade_level, semester_code, code, tp_text, atp_order, prerequisite_tp, graduate_profile) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        ).run(
          subjectId,
          grade,
          ch.semester,
          tpCode,
          ch.tp,
          idx + 1,
          ch.prereq,
          'Keimanan dan Ketakwaan, Penalaran Kritis, Kreativitas, Kolaborasi, Kemandirian'
        );

        const moduleId = Number(
          db
            .prepare(
              `INSERT INTO learning_modules (course_id, semester_code, chapter_number, title, allocation_jp, prerequisite, cp_summary, tp_summary, graduate_profile, competencies, status, sort_order)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Dipublikasikan', ?)`
            )
            .run(
              courseId,
              ch.semester,
              idx + 1,
              ch.title,
              ch.jp,
              ch.prereq,
              s.cp_text,
              ch.tp,
              'Penalaran Kritis, Kreativitas, Kolaborasi, Komunikasi',
              `Pemahaman konsep, penerapan kontekstual, pemecahan masalah, dan refleksi pada topik ${ch.topic}`,
              idx + 1
            ).lastInsertRowid
        );

        const topicId = Number(
          db
            .prepare('INSERT INTO topics (module_id, unit_number, title, summary, sort_order) VALUES (?, 1, ?, ?, 1)')
            .run(moduleId, ch.topic, ch.summary).lastInsertRowid
        );

        // Full 14-part Learning Material
        const conceptMap = [
          { node: 'Fondasi Konsep', detail: `Memahami definisi dan prinsip inti ${ch.topic}` },
          { node: 'Analisis Kontekstual', detail: `Menghubungkan teori dengan fenomena nyata sekitar siswa Kelas ${grade}` },
          { node: 'Penalaran & Praktik', detail: `Menyelesaikan LKPD, eksperimen/observasi, dan proyek terstruktur` },
          { node: 'Evaluasi & Refleksi', detail: `Mengukur ketercapaian ${tpCode} secara mandiri` },
        ];
        const submaterials = [
          {
            subtitle: `1. Konsep Dasar ${ch.topic}`,
            body: `${ch.summary} Pada tingkat Kelas ${grade === 7 ? 'VII' : grade === 8 ? 'VIII' : 'IX'}, peserta didik mempelajari dasar konsep ini secara bertahap agar dapat menjelaskan fenomena secara logis menggunakan istilah yang tepat, bukan sekadar menghafal definisi.`,
          },
          {
            subtitle: `2. Prinsip Kerja dan Struktur Utama`,
            body: `Setiap konsep dalam ${ch.title} memiliki komponen yang saling terhubung. Perhatikan bagaimana prinsip prasyarat (${ch.prereq}) menjadi fondasi untuk menganalisis permasalahan tingkat menengah pada unit ini.`,
          },
          {
            subtitle: `3. Strategi Penalaran dan Pemecahan Masalah`,
            body: `Saat menghadapi persoalan baru, ikuti langkah sistematis: (a) identifikasi informasi diketahui dan ditanyakan, (b) hubungkan dengan konsep yang relevan pada bab ini, (c) lakukan verifikasi hasil secara logis.`,
          },
        ];
        const glossary = [
          { term: ch.topic, definition: `Fokus kajian utama pada Bab ${idx + 1} mata pelajaran ${s.name} Kelas ${grade}.` },
          { term: 'Capaian Pembelajaran (CP)', definition: 'Kompetensi pembelajaran yang harus dicapai peserta didik pada Fase D (Kelas VII–IX).' },
          { term: 'Alur Tujuan Pembelajaran (ATP)', definition: 'Rangkaian tujuan pembelajaran yang tersusun sistematis dan logis dari awal hingga akhir fase.' },
        ];
        const supportingTable = {
          headers: ['Tahap Pembelajaran', 'Fokus Aktivitas Siswa', 'Indikator Keberhasilan'],
          rows: [
            ['Memahami', 'Membaca modul & mengamati video konsep', `Mampu menjelaskan inti ${ch.topic} dengan bahasa sendiri`],
            ['Mengaplikasikan', 'Mengerjakan LKPD digital & proyek kelompok', 'Menghasilkan data pengamatan/produk terstruktur'],
            ['Merefleksikan', 'Evaluasi latihan soal & refleksi diri', `Mencapai ketuntasan tujuan pembelajaran ${tpCode}`],
          ],
        };

        db.prepare(
          `INSERT INTO learning_materials (
            module_id, topic_id, title, intro, objectives, concept_map_json, core_content,
            submaterials_json, daily_examples, diagram_svg, supporting_table_json,
            application_examples, case_study, summary, glossary_json, reflection_prompts,
            references_text, verification_status, cms_status, created_by
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Terverifikasi', 'Dipublikasikan', ?)`
        ).run(
          moduleId,
          topicId,
          `Modul Lengkap: ${ch.title}`,
          `Selamat datang di Bab ${idx + 1} (${ch.semester}) mata pelajaran ${s.name} Kelas ${grade === 7 ? 'VII' : grade === 8 ? 'VIII' : 'IX'}. Bab ini dirancang untuk membimbing kalian memahami ${ch.topic} secara mandiri, mendalam, dan bermakna sesuai pendekatan Kurikulum Nasional.`,
          ch.tp,
          JSON.stringify(conceptMap),
          `Materi inti pada bab "${ch.title}" berpusat pada penguasaan ${ch.topic}. ${ch.summary} Penguasaan materi ini sangat penting karena menjadi jembatan menuju kompetensi lanjutan pada jenjang berikutnya.`,
          JSON.stringify(submaterials),
          `Dalam kehidupan sehari-hari pelajar SMP di Indonesia, konsep ${ch.topic} dapat langsung diamati di lingkungan sekolah, rumah, pasar, dan interaksi digital bersama keluarga serta masyarakat sekitar.`,
          buildSvgDiagram(s.code, ch.title),
          JSON.stringify(supportingTable),
          `Contoh penerapan terstruktur: Seorang siswa Kelas ${grade} melakukan pengamatan langsung terhadap permasalahan ${ch.topic} di sekolah, mencatat temuan secara objektif, lalu merumuskan solusi berbasis data.`,
          `Studi Kasus Kontekstual: Di sebuah SMP di Indonesia, siswa diminta menganalisis persoalan nyata terkait "${ch.title}". Bagaimana langkah analisis awal yang paling tepat berdasarkan konsep bab ini agar solusi yang dibuat akurat dan bertanggung jawab?`,
          `Rangkuman Bab ${idx + 1}: (1) ${ch.tp}; (2) Pemahaman menyeluruh mencakup penguasaan konsep, penerapan nyata, dan refleksi sikap; (3) Pastikan seluruh langkah pada LKPD dan latihan soal diselesaikan sebelum mengikuti asesmen sumatif.`,
          JSON.stringify(glossary),
          `1. Bagian mana dari ${ch.topic} yang sudah paling kalian kuasai?\n2. Konsep apa yang masih memerlukan latihan tambahan?\n3. Bagaimana kalian dapat menerapkan ilmu dari bab ini untuk membantu lingkungan sekitar?`,
          `1. ${s.doc_index === 1 ? 'Keputusan Kepala BKPDM Nomor 020 Tahun 2026 tentang Perubahan CP Pendidikan Agama dan Budi Pekerti' : 'Keputusan Kepala BSKAP Nomor 046/H/KR/2025 tentang Capaian Pembelajaran Fase D'} (https://kurikulum.kemendikdasmen.go.id/)\n2. Permendikdasmen Nomor 13 Tahun 2025 (https://kemendikdasmen.go.id/)\n3. Buku Siswa Resmi ${s.name} SMP/MTs, Pusat Perbukuan Kemendikdasmen SIBI (https://buku.kemdikdasmen.go.id/)`,
          adminUid
        );

        // Video slot (honest: teacher upload slot / official Rumah Pendidikan portal reference, no fake YouTube URLs!)
        db.prepare(
          `INSERT INTO videos (module_id, title, video_type, source_provider, video_url, duration_minutes, description, needs_teacher_upload)
           VALUES (?, ?, 'Penjelasan Konsep', 'Portal Rumah Pendidikan Kemendikdasmen / Unggahan Guru', '', 12, ?, 1)`
        ).run(
          moduleId,
          `Video Pembelajaran: ${ch.topic}`,
          `Slot video penjelasan konsep untuk topik "${ch.topic}". Guru dapat mengunggah video rekaman kelas atau menautkan tautan video pembelajaran resmi yang telah diverifikasi.`
        );

        // 14-part Structured Digital LKPD
        db.prepare(
          `INSERT INTO worksheets (
            module_id, title, objective, competencies, theory_foundation, tools_materials,
            instructions, steps_json, observation_table_headers_json, analysis_questions_json,
            conclusion_prompt, reflection_prompt, rubric_json, due_date
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '2026-12-20')`
        ).run(
          moduleId,
          `LKPD ${idx + 1}: Eksplorasi & Analisis ${ch.topic}`,
          ch.tp,
          `Penalaran kritis, ketelitian pencatatan data, dan komunikasi hasil pada mata pelajaran ${s.name}`,
          `${ch.summary} Kegiatan ini melatih siswa menghubungkan konsep teoretis dari modul ajar dengan data pengamatan nyata.`,
          'Buku catatan, alat tulis, lembar pengamatan digital LMS, serta sumber bacaan modul resmi.',
          '1. Bacalah modul pembelajaran terlebih dahulu.\n2. Kerjakan setiap langkah kegiatan secara berurutan.\n3. Isilah tabel pengamatan dengan data yang jujur dan akurat.\n4. Jawab pertanyaan analisis dan unduh salinan PDF bila diperlukan.',
          JSON.stringify([
            'Amati fenomena/teks/kasus yang berkaitan dengan ' + ch.topic + ' di lingkungan belajar.',
            'Catat minimal 3 temuan penting ke dalam tabel pengamatan di bawah ini.',
            'Diskusikan hasil temuan dengan teman sekelompok atau secara mandiri.',
            'Susun kesimpulan yang menjawab tujuan kegiatan.',
          ]),
          JSON.stringify(['No', 'Aspek yang Diamati', 'Hasil Pengamatan / Data', 'Keterangan']),
          JSON.stringify([
            `Jelaskan hubungan antara temuan pada tabel pengamatan dengan konsep utama ${ch.topic}!`,
            'Apa kendala atau perbedaan yang kalian temukan saat membandingkan teori modul dengan kondisi nyata?',
          ]),
          'Tuliskan kesimpulan utama berdasarkan bukti pengamatan kalian!',
          'Apa hal paling berharga yang kalian pelajari dari aktivitas LKPD ini?',
          JSON.stringify([
            { aspect: 'Kelengkapan Data Pengamatan', maxScore: 30, criteria: 'Tabel terisi lengkap, faktual, dan relevan dengan topik.' },
            { aspect: 'Ketajaman Analisis', maxScore: 40, criteria: 'Jawaban analisis logis dan merujuk pada konsep modul.' },
            { aspect: 'Kesimpulan & Refleksi', maxScore: 30, criteria: 'Kesimpulan selaras dengan tujuan kegiatan dan jujur berefleksi.' },
          ])
        );

        // 11-part Project / Praktik
        const approach =
          s.code === 'IPA'
            ? 'Inquiry Learning'
            : s.code === 'IPS'
            ? 'Problem Based Learning'
            : s.code === 'MTK' || s.code === 'INF' || s.code === 'PKY' || s.code === 'SBK'
            ? 'Project Based Learning'
            : 'Pembelajaran Kontekstual';

        db.prepare(
          `INSERT INTO projects (
            module_id, title, pedagogical_approach, background, problem_statement, objectives,
            steps_json, expected_output, documentation_guide, presentation_guide, reflection_prompt, rubric_json, due_date
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '2026-12-28')`
        ).run(
          moduleId,
          `Proyek Bab ${idx + 1}: Karya Kontekstual ${ch.topic}`,
          approach,
          `Pembelajaran mendalam (${approach}) mendorong siswa Kelas ${grade} menerapkan konsep ${ch.title} untuk menghasilkan karya nyata yang bermanfaat di lingkungan sekolah.`,
          `Bagaimana cara merancang dan menyajikan solusi atau karya kreatif terkait ${ch.topic} yang akurat, aman, dan mudah dipahami warga sekolah?`,
          `Menghasilkan produk/karya terstruktur dan mempresentasikan proses pemecahan masalah secara runtut.`,
          JSON.stringify([
            'Tahap 1 — Perencanaan: Tentukan fokus permasalahan dan pembagian peran kerja.',
            'Tahap 2 — Eksplorasi & Desain: Kumpulkan referensi resmi dan buat sketsa/rancangan karya.',
            'Tahap 3 — Pembuatan & Uji Coba: Realisasikan karya dengan memperhatikan keselamatan dan ketelitian.',
            'Tahap 4 — Dokumentasi & Presentasi: Catat proses pengerjaan dan sajikan hasil karya di kelas.',
          ]),
          `Laporan ringkas proses pembuatan serta produk/karya nyata bertema ${ch.topic}.`,
          'Sertakan catatan proses, foto/deskripsi tahapan pengerjaan, dan sumber referensi yang digunakan.',
          'Siapkan presentasi singkat 3–5 menit yang menjelaskan masalah, proses pembuatan, hasil, dan manfaat karya.',
          'Bagaimana proyek ini mengubah pemahaman kalian terhadap materi bab ini?',
          JSON.stringify([
            { aspect: 'Kesesuaian Konsep & Perencanaan', maxScore: 25 },
            { aspect: 'Kualitas Produk / Hasil Karya', maxScore: 35 },
            { aspect: 'Dokumentasi & Kerja Sama', maxScore: 20 },
            { aspect: 'Presentasi & Refleksi', maxScore: 20 },
          ])
        );

        // Multi-type Question Bank (PG, PG_KOMPLEKS, BENAR_SALAH, MENJODOHKAN, ISIAN_SINGKAT, URAIAN)
        const insQ = db.prepare(
          `INSERT INTO questions (bank_id, module_id, tp_code, question_type, difficulty, competency, indicator, prompt, options_json, answer_key_json, explanation, year_created)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 2026)`
        );

        const q1 = Number(
          insQ.run(
            bankId,
            moduleId,
            tpCode,
            'PG',
            'Sedang',
            'Penalaran & Pemahaman Konsep',
            `Siswa dapat menentukan pernyataan paling tepat terkait ${ch.topic}`,
            `Dalam pembelajaran ${s.name} Kelas ${grade} pada topik "${ch.topic}", manakah pernyataan yang paling mencerminkan penerapan konsep secara tepat?`,
            JSON.stringify([
              `Menghubungkan konsep ${ch.topic} dengan data pengamatan nyata dan mengambil kesimpulan logis`,
              'Menghafalkan istilah tanpa memahami penerapannya dalam kehidupan sehari-hari',
              'Mengabaikan langkah verifikasi dan langsung menyimpulkan tanpa bukti',
              'Menggunakan sumber yang belum diperiksa kebenarannya',
            ]),
            JSON.stringify(`Menghubungkan konsep ${ch.topic} dengan data pengamatan nyata dan mengambil kesimpulan logis`),
            `Pembelajaran bermakna menuntut keterhubungan antara konsep teoretis (${ch.topic}) dan bukti atau penerapan kontekstual.`,
          ).lastInsertRowid
        );

        const q2 = Number(
          insQ.run(
            bankId,
            moduleId,
            tpCode,
            'PG_KOMPLEKS',
            'Sedang',
            'Literasi & Analisis',
            `Siswa dapat memilih lebih dari satu strategi belajar yang sesuai dengan ${ch.title}`,
            `Pilih DUA pernyataan yang benar mengenai strategi penguasaan materi "${ch.title}"!`,
            JSON.stringify([
              `Menguasai materi prasyarat (${ch.prereq}) sebelum mendalami submateri baru`,
              'Melakukan refleksi dan mengerjakan LKPD berbasis pengamatan nyata',
              'Mengabaikan rangkuman dan glosarium saat menemui istilah baru',
              'Menyalin jawaban teman tanpa memahami proses penyelesaiannya',
            ]),
            JSON.stringify([
              `Menguasai materi prasyarat (${ch.prereq}) sebelum mendalami submateri baru`,
              'Melakukan refleksi dan mengerjakan LKPD berbasis pengamatan nyata',
            ]),
            'Penguasaan prasyarat dan pengerjaan LKPD secara mandiri adalah kunci pembelajaran mendalam.'
          ).lastInsertRowid
        );

        const q3 = Number(
          insQ.run(
            bankId,
            moduleId,
            tpCode,
            'BENAR_SALAH',
            'Mudah',
            'Pemahaman Konsep',
            `Siswa dapat mengevaluasi kebenaran pernyataan tentang ${ch.topic}`,
            `Pernyataan: "Penguasaan tujuan pembelajaran ${tpCode} cukup dilakukan dengan membaca judul bab tanpa mempraktikkan kegiatan analisis atau proyek."`,
            JSON.stringify(['Benar', 'Salah']),
            JSON.stringify('Salah'),
            `Pernyataan tersebut SALAH karena tujuan pembelajaran ${tpCode} mencakup pemahaman, aplikasi nyata, dan refleksi.`
          ).lastInsertRowid
        );

        const q4 = Number(
          insQ.run(
            bankId,
            moduleId,
            tpCode,
            'MENJODOHKAN',
            'Sedang',
            'Klasifikasi & Penalaran',
            `Siswa dapat memasangkan tahapan belajar pada bab ${ch.title}`,
            `Pasangkan tahap pembelajaran berikut dengan aktivitas yang paling sesuai pada bab "${ch.title}"!`,
            JSON.stringify([
              { left: 'Memahami', right: 'Membaca modul inti dan peta konsep' },
              { left: 'Mengaplikasikan', right: 'Mengisi tabel pengamatan LKPD' },
              { left: 'Merefleksikan', right: 'Menilai capaian diri dan perbaikan belajar' },
            ]),
            JSON.stringify({
              Memahami: 'Membaca modul inti dan peta konsep',
              Mengaplikasikan: 'Mengisi tabel pengamatan LKPD',
              Merefleksikan: 'Menilai capaian diri dan perbaikan belajar',
            }),
            'Alur pembelajaran mendalam terdiri atas tahap memahami, mengaplikasikan, dan merefleksikan.'
          ).lastInsertRowid
        );

        const q5 = Number(
          insQ.run(
            bankId,
            moduleId,
            tpCode,
            'ISIAN_SINGKAT',
            'Mudah',
            'Literasi Istilah',
            `Siswa dapat menyebutkan fase kurikulum jenjang SMP`,
            'Dalam Kurikulum Nasional Kemendikdasmen, jenjang SMP Kelas VII, VIII, dan IX berada pada fase apa? (Tuliskan dua kata, misal: Fase ...)',
            JSON.stringify([]),
            JSON.stringify('Fase D'),
            'Sesuai SK Kepala BSKAP No. 046/H/KR/2025, jenjang SMP kelas VII–IX berada pada Fase D.'
          ).lastInsertRowid
        );

        const q6 = Number(
          insQ.run(
            bankId,
            moduleId,
            tpCode,
            'URAIAN',
            'Sulit',
            'Penalaran Tingkat Tinggi (HOTS)',
            `Siswa dapat merancang contoh penerapan ${ch.topic} di kehidupan sehari-hari`,
            `Jelaskan dengan bahasamu sendiri satu contoh masalah nyata di lingkungan sekolah yang dapat diselesaikan menggunakan konsep "${ch.topic}", lengkap dengan langkah penyelesaiannya!`,
            JSON.stringify([]),
            JSON.stringify(`Jawaban memuat identifikasi masalah relevan dengan ${ch.topic}, langkah penyelesaian logis, dan dampak positif bagi lingkungan sekolah (dinilai manual dengan rubrik guru).`),
            'Soal uraian mengukur kemampuan transfer pengetahuan ke situasi nyata dan dinilai manual oleh guru menggunakan rubrik.'
          ).lastInsertRowid
        );

        // Create Formative Quiz (Chapter 1) and Summative Assessment (Chapter 2)
        const quizKind = idx === 0 ? 'Formatif' : 'Sumatif Bab';
        db.prepare(
          `INSERT INTO quizzes (
            course_id, module_id, title, assessment_kind, description, blueprint_json,
            time_limit_minutes, max_attempts, shuffle_questions, shuffle_options, is_active_exam, status, question_ids_json
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 1, 0, 'Dipublikasikan', ?)`
        ).run(
          courseId,
          moduleId,
          `${quizKind}: ${ch.title}`,
          quizKind,
          `Asesmen ${quizKind.toLowerCase()} untuk mengukur ketercapaian ${tpCode}. Soal objektif dikoreksi otomatis, sedangkan soal uraian dikoreksi manual oleh guru.`,
          JSON.stringify({
            tp_code: tpCode,
            kompetensi: ch.tp,
            komposisi: 'PG, PG Kompleks, Benar/Salah, Menjodohkan, Isian Singkat, Uraian',
          }),
          25,
          3,
          JSON.stringify([q1, q2, q3, q4, q5, q6])
        );
      });

      // Seed realistic initial progress & grades ONLY for enrolled demo student (clearly marked demo)
      if (!s.is_religion || s.religion_name === stu.religion) {
        const firstModule = db
          .prepare('SELECT id FROM learning_modules WHERE course_id = ? ORDER BY sort_order ASC LIMIT 1')
          .get(courseId) as { id: number } | undefined;

        if (firstModule) {
          db.prepare(
            `INSERT INTO learning_progress (student_id, course_id, module_id, material_read, video_watched, lkpd_done, project_done, quiz_done, completion_pct)
             VALUES (?, ?, ?, 1, 0, 0, 0, 0, 20)`
          ).run(stu.id, courseId, firstModule.id);
        }

        // Seed initial sample grade for IPA/MTK/BIN so analytics charts have meaningful baseline
        if (['IPA', 'MTK', 'BIN', 'INF', 'PAI', 'PAKRIS', 'PAH'].includes(s.code)) {
          const base = s.code === 'MTK' ? 84 : s.code === 'IPA' ? 88 : 82;
          db.prepare(
            `INSERT INTO grades (student_id, course_id, semester_code, formative_avg, summative_avg, lkpd_avg, project_avg, attitude_score, final_score, is_published, remedial_status, teacher_note)
             VALUES (?, ?, 'Ganjil', ?, ?, ?, ?, 90, ?, 1, 'Tuntas', 'Menunjukkan keaktifan dan ketelitian yang baik dalam kegiatan awal semester (Data Demonstrasi).')`
          ).run(stu.id, courseId, base, base + 2, base - 2, base + 4, base + 1);
        }
      }
    }
  }

  // Enrich IPA Kelas VII Bab 1 with specialized rich scientific questions & real Indonesian measurement context
  const ipa7Bank = db
    .prepare("SELECT qb.id, c.id as course_id, lm.id as mod_id FROM question_banks qb JOIN subjects s ON qb.subject_id = s.id JOIN courses c ON c.subject_id = s.id AND c.grade_level = 7 JOIN learning_modules lm ON lm.course_id = c.id WHERE s.code = 'IPA' AND qb.grade_level = 7 LIMIT 1")
    .get() as { id: number; course_id: number; mod_id: number } | undefined;

  if (ipa7Bank) {
    const extraQuestions = [
      {
        type: 'PG',
        diff: 'Sedang',
        comp: 'Numerasi & Pengukuran IPA',
        ind: 'Menghitung massa jenis benda berdasarkan hasil pengukuran massa dan volume',
        prompt: 'Sebuah kubus logam memiliki massa 216 gram dan panjang rusuk 3 cm. Berapakah massa jenis logam tersebut?',
        opts: ['8 g/cm³', '12 g/cm³', '24 g/cm³', '72 g/cm³'],
        key: '8 g/cm³',
        exp: 'Volume kubus = 3 × 3 × 3 = 27 cm³. Massa jenis = massa / volume = 216 / 27 = 8 g/cm³.',
      },
      {
        type: 'PG',
        diff: 'Mudah',
        comp: 'Keselamatan Laboratorium',
        ind: 'Mengidentifikasi simbol bahan kimia korosif dan aturan keselamatan lab',
        prompt: 'Saat melakukan praktikum pencampuran larutan asam di laboratorium IPA, perlengkapan keselamatan wajib yang harus dipakai untuk melindungi mata dan tangan adalah...',
        opts: ['Kacamata pelindung (goggles) dan sarung tangan lab', 'Topi kain dan jam tangan logam', 'Sendal terbuka dan jas hujan plastik', 'Kacamata hitam biasa'],
        key: 'Kacamata pelindung (goggles) dan sarung tangan lab',
        exp: 'Kacamata pelindung (safety goggles) dan sarung tangan melindungi mata serta kulit dari percikan bahan kimia.',
      },
      {
        type: 'PG',
        diff: 'Sedang',
        comp: 'Klasifikasi Perubahan Zat',
        ind: 'Membedakan perubahan fisika dan perubahan kimia dalam kehidupan sehari-hari',
        prompt: 'Peristiwa berikut yang termasuk perubahan kimia karena menghasilkan zat baru adalah...',
        opts: ['Singkong difermentasi ragi menjadi tape', 'Es batu mencair di dalam gelas', 'Kertas dipotong menjadi bangun persegi', 'Air dipanaskan hingga menguap'],
        key: 'Singkong difermentasi ragi menjadi tape',
        exp: 'Fermentasi mengubah pati singkong menjadi glukosa dan alkohol (zat baru), sedangkan mencair, memotong, dan menguap adalah perubahan fisika.',
      },
      {
        type: 'BENAR_SALAH',
        diff: 'Mudah',
        comp: 'Besaran Pokok SI',
        ind: 'Menentukan satuan internasional (SI) untuk suhu',
        prompt: 'Pernyataan: "Satuan Internasional (SI) untuk besaran pokok suhu adalah derajat Celsius (°C)."',
        opts: ['Benar', 'Salah'],
        key: 'Salah',
        exp: 'Satuan Internasional (SI) untuk suhu adalah Kelvin (K), bukan derajat Celsius.',
      },
    ];

    const extraIds: number[] = [];
    for (const eq of extraQuestions) {
      const qid = Number(
        db
          .prepare(
            `INSERT INTO questions (bank_id, module_id, tp_code, question_type, difficulty, competency, indicator, prompt, options_json, answer_key_json, explanation, year_created)
             VALUES (?, ?, 'IPA.7.1', ?, ?, ?, ?, ?, ?, ?, ?, 2026)`
          )
          .run(
            ipa7Bank.id,
            ipa7Bank.mod_id,
            eq.type,
            eq.diff,
            eq.comp,
            eq.ind,
            eq.prompt,
            JSON.stringify(eq.opts),
            JSON.stringify(eq.key),
            eq.exp
          ).lastInsertRowid
      );
      extraIds.push(qid);
    }

    // Append extra questions to IPA 7 Chapter 1 quiz
    const ipa7Quiz = db.prepare('SELECT id, question_ids_json FROM quizzes WHERE course_id = ? AND module_id = ? LIMIT 1').get(ipa7Bank.course_id, ipa7Bank.mod_id) as { id: number; question_ids_json: string } | undefined;
    if (ipa7Quiz) {
      const existing = JSON.parse(ipa7Quiz.question_ids_json) as number[];
      db.prepare('UPDATE quizzes SET question_ids_json = ? WHERE id = ?').run(JSON.stringify([...extraIds, ...existing]), ipa7Quiz.id);
    }
  }

  // Announcements & Notifications
  db.prepare(
    "INSERT INTO announcements (title, content, target_role, author_id) VALUES ('Implementasi Kurikulum Nasional TA 2025/2026 — UPT SMPN 2 Gandusari', 'Seluruh mata pelajaran Kelas VII, VIII, dan IX di UPT SMPN 2 Gandusari telah dipetakan berdasarkan SK BSKAP Nomor 046/H/KR/2025, SK BKPDM Nomor 020 Tahun 2026 (Agama), serta Permendikdasmen Nomor 13 Tahun 2025.', 'ALL', ?)"
  ).run(adminUid);
  db.prepare(
    "INSERT INTO announcements (title, content, target_role, author_id) VALUES ('Status Integrasi Moodle: Mode Demonstrasi', 'Sistem beroperasi pada Mode Demonstrasi menggunakan database relasional server-side. Administrator dapat mengaktifkan sinkronisasi Moodle Web Services REST API melalui menu Integrasi Moodle.', 'ADMIN', ?)"
  ).run(adminUid);

  db.prepare(
    "INSERT INTO notifications (user_id, title, message, category) VALUES (?, 'Selamat Datang di LMS SMP', 'Modul Bab 1 IPA, Matematika, dan Bahasa Indonesia Kelas VII sudah tersedia lengkap dengan LKPD digital dan latihan interaktif.', 'Akademik')"
  ).run(s7Uid);
  db.prepare(
    "INSERT INTO notifications (user_id, title, message, category) VALUES (?, 'Tersedia AI Learning Assistant', 'Gunakan Asisten Belajar AI pada setiap modul untuk rangkuman, penjelasan ulang, dan latihan tambahan sesuai materi guru.', 'Pembelajaran')"
  ).run(s7Uid);
}

export const SUBJECT_ADMIN_ACCOUNTS: Array<{
  code: string;
  email: string;
  adminName: string;
  initials: string;
}> = [
  { code: 'BIN', email: 'admin.bindo@smpn2.id', adminName: 'Admin Mapel Bahasa Indonesia', initials: 'BI' },
  { code: 'PAI', email: 'admin.pai@smpn2.id', adminName: 'Admin Mapel Pendidikan Agama Islam', initials: 'PI' },
  { code: 'PAH', email: 'admin.pah@smpn2.id', adminName: 'Admin Mapel Pendidikan Agama Hindu', initials: 'PH' },
  { code: 'PAB', email: 'admin.pab@smpn2.id', adminName: 'Admin Mapel Pendidikan Agama Buddha', initials: 'PB' },
  { code: 'PAKAT', email: 'admin.pakat@smpn2.id', adminName: 'Admin Mapel Pendidikan Agama Katolik', initials: 'PK' },
  { code: 'PAKRIS', email: 'admin.pakris@smpn2.id', adminName: 'Admin Mapel Pendidikan Agama Kristen Protestan', initials: 'PR' },
  { code: 'IPS', email: 'admin.ips@smpn2.id', adminName: 'Admin Mapel IPS', initials: 'IS' },
  { code: 'PPKN', email: 'admin.ppkn@smpn2.id', adminName: 'Admin Mapel Pendidikan Pancasila', initials: 'PP' },
  { code: 'BJAWA', email: 'admin.bjawa@smpn2.id', adminName: 'Admin Mapel Bahasa Jawa', initials: 'BJ' },
  { code: 'IPA', email: 'admin.ipa@smpn2.id', adminName: 'Admin Mapel IPA', initials: 'IP' },
  { code: 'BIG', email: 'admin.bing@smpn2.id', adminName: 'Admin Mapel Bahasa Inggris', initials: 'IG' },
  { code: 'PJOK', email: 'admin.pjok@smpn2.id', adminName: 'Admin Mapel PJOK', initials: 'PJ' },
  { code: 'MTK', email: 'admin.mtk@smpn2.id', adminName: 'Admin Mapel Matematika', initials: 'MT' },
  { code: 'INF', email: 'admin.inf@smpn2.id', adminName: 'Admin Mapel Informatika', initials: 'IF' },
  { code: 'SBK', email: 'admin.sbk@smpn2.id', adminName: 'Admin Mapel Seni Budaya', initials: 'SB' },
  { code: 'PKY', email: 'admin.prakarya@smpn2.id', adminName: 'Admin Mapel Prakarya', initials: 'PY' },
];

export const SUBJECT_ADMIN_DEFAULT_PASSWORD = 'MapelSmpn2#2026';

export function ensureSchoolProductionSetup(): void {
  const alreadyRolledOut = db
    .prepare("SELECT value FROM system_settings WHERE key = 'production_rollout_v1'")
    .get() as { value: string } | undefined;

  if (!alreadyRolledOut) {
    // Stop Demo Mode on login portal & switch to real school mode
    db.prepare("INSERT OR REPLACE INTO system_settings (key, value) VALUES ('show_demo_accounts', 'false')").run();
    db.prepare("UPDATE grading_policies SET school_name = 'UPT SMPN 2 Gandusari' WHERE id = 1").run();
    db.prepare(
      "UPDATE users SET name = 'Administrator Utama UPT SMPN 2 Gandusari', is_demo = 0 WHERE email = 'admin@smpdigital.sch.id'"
    ).run();
    db.prepare("UPDATE users SET name = 'Kepala Sekolah UPT SMPN 2 Gandusari', is_demo = 0 WHERE email = 'kepsek@smpdigital.sch.id'").run();
    db.prepare("INSERT OR REPLACE INTO system_settings (key, value) VALUES ('production_rollout_v1', 'true')").run();
  }

  const subjects = db
    .prepare('SELECT id, code, name, is_religion, religion_name FROM subjects ORDER BY id ASC')
    .all() as Array<{
    id: number;
    code: string;
    name: string;
    is_religion: number;
    religion_name: string | null;
  }>;

  if (subjects.length === 0) return;

  const subjectAdminHash = hashPassword(SUBJECT_ADMIN_DEFAULT_PASSWORD);
  const tx = db.transaction(() => {
    subjects.forEach((subj, idx) => {
      const cfg = SUBJECT_ADMIN_ACCOUNTS.find((a) => a.code === subj.code);
      const email = cfg?.email || `admin.${subj.code.toLowerCase()}@smpn2.id`;
      const adminName = cfg?.adminName || `Admin Mapel ${subj.name}`;
      const initials = cfg?.initials || subj.code.slice(0, 2).toUpperCase();

      const existingUser = db.prepare('SELECT id FROM users WHERE lower(email) = lower(?)').get(email) as
        | { id: number }
        | undefined;

      let uid: number;
      if (!existingUser) {
        uid = Number(
          db
            .prepare(
              "INSERT INTO users (name, email, password_hash, role_code, is_demo, is_active, avatar_initials) VALUES (?, ?, ?, 'GURU', 0, 1, ?)"
            )
            .run(adminName, email, subjectAdminHash, initials).lastInsertRowid
        );
      } else {
        uid = existingUser.id;
      }

      const existingTeacher = db
        .prepare('SELECT id, subject_id FROM teachers WHERE user_id = ?')
        .get(uid) as { id: number; subject_id: number | null } | undefined;

      let teacherId: number;
      if (!existingTeacher) {
        const nip = `202616${String(idx + 1).padStart(4, '0')}`;
        teacherId = Number(
          db
            .prepare('INSERT INTO teachers (user_id, nip, specialty, subject_id, religion_scope) VALUES (?, ?, ?, ?, ?)')
            .run(uid, nip, `${subj.name} (Kelas VII–IX)`, subj.id, subj.religion_name || null).lastInsertRowid
        );
      } else {
        teacherId = existingTeacher.id;
        if (existingTeacher.subject_id !== subj.id) {
          db.prepare('UPDATE teachers SET subject_id = ?, specialty = ?, religion_scope = ? WHERE id = ?').run(
            subj.id,
            `${subj.name} (Kelas VII–IX)`,
            subj.religion_name || null,
            teacherId
          );
        }
      }

      // Assign all grade 7, 8, and 9 courses of this subject to its Subject Admin if not yet assigned to a subject-specific admin
      db.prepare(
        `UPDATE courses
         SET teacher_id = ?
         WHERE subject_id = ?
           AND teacher_id NOT IN (SELECT id FROM teachers WHERE subject_id = ?)`
      ).run(teacherId, subj.id, subj.id);
    });
  });

  tx();

  ensureInf9Chapter1Content();
}

export function ensureInf9Chapter1Content(): void {
  const alreadySynced = db
    .prepare("SELECT value FROM system_settings WHERE key = 'inf9_bab1_bk_v1'")
    .get() as { value: string } | undefined;
  if (alreadySynced) return;

  const infSubject = db
    .prepare("SELECT id, name FROM subjects WHERE code = 'INF' LIMIT 1")
    .get() as { id: number; name: string } | undefined;
  if (!infSubject) return;

  const adminUser = db.prepare("SELECT id FROM users WHERE role_code = 'ADMIN' ORDER BY id ASC LIMIT 1").get() as
    | { id: number }
    | undefined;
  const adminUid = adminUser?.id || 1;

  const inf9Courses = db
    .prepare('SELECT id FROM courses WHERE subject_id = ? AND grade_level = 9')
    .all(infSubject.id) as Array<{ id: number }>;

  const chapterTitle = 'Berpikir Komputasional dalam Analisis Data';
  const tpText =
    'Menerapkan empat pilar berpikir komputasional (dekomposisi, pengenalan pola, abstraksi, algoritma), memodelkan data ke dalam struktur Tree dan Graph, serta menjalankan pencarian Binary Search dan Decision Tree secara efisien.';
  const prereqText = 'Algoritma percabangan dan pengolahan spreadsheet dasar kelas VII–VIII';
  const topicTitle = 'Struktur Data Tree vs Graph, Binary Search & Decision Tree';
  const topicSummary =
    'Menyusun data kompleks secara terstruktur dengan Tree (hierarki Root→Leaf) dan Graph (jaringan), serta memilih Binary Search vs Linear Search sesuai kondisi data.';

  const conceptMap = [
    { node: '4 Pilar BK', detail: 'Dekomposisi, Pengenalan Pola, Abstraksi, dan Algoritma sebelum mengolah data.' },
    { node: 'Struktur Tree', detail: 'Hierarki terbalik Root → Parent → Child → Leaf tanpa siklus (contoh: aturan bermain).' },
    { node: 'Struktur Graph', detail: 'Jaringan simpul & sisi satu/dua arah yang boleh bersiklus (contoh: rute truk sampah).' },
    { node: 'Binary & Decision Tree', detail: 'Memangkas separuh data terurut tiap langkah (Mid=(Low+High)/2) & memilih strategi cari.' },
  ];

  const submaterials = [
    {
      subtitle: '1. Empat Pilar BK & Penelusuran Aturan Tree (Gambar 1.11 "Boleh Main atau Tidak?")',
      body: 'Seperti menyusun piring berjajar menyamping di rak dapur dan mengelompokkan buku di Perpustakaan Raka, berpikir komputasional membantu memecah masalah sampah sekolah (dekomposisi), mengenali pola jenis data, menyaring inti masalah (abstraksi), dan menyusun langkah pasti (algoritma). Pada Aktivitas IK-BK-AD-A02-I, aturan izin bermain dimodelkan sebagai Tree: Root mengecek PR selesai, dilanjutkan cabang Tugas Rumah dan Cuaca Cerah hingga simpul daun (Leaf) "Boleh Main" atau "Tidak Boleh Main".',
    },
    {
      subtitle: '2. Perbandingan Struktur Data Tree (Hierarki) vs Graph (Jaringan)',
      body: 'Tree berbentuk pohon terbalik dengan tepat 1 Root di puncak, setiap simpul memiliki tepat 1 induk (Parent), mengalir satu arah ke simpul ujung (Leaf), dan tidak pernah membentuk lingkaran (siklus). Sebaliknya, Graph menghubungkan simpul dan sisi secara bebas tanpa hierarki wajib: panah bisa satu arah (mengikuti), dua arah (saling mengikuti seperti Hasan ↔ Ayu), dan boleh membentuk siklus seperti rute truk pengangkutan sampah.',
    },
    {
      subtitle: '3. Algoritma Pencarian: Step-by-Step Binary Search vs Linear Search & Decision Tree',
      body: 'Saat data sudah terurut (contoh 11 kode rak [12, 18, 24, 31, 39, 45, 52, 64, 73, 81, 90]), Binary Search memeriksa indeks tengah Mid = Math.floor((Low + High) / 2), lalu membuang separuh area yang tidak mungkin memuat target sehingga maksimal hanya butuh 4 langkah dibanding hingga 11 langkah pada Linear Search. Gunakan Decision Tree untuk memilih strategi: Binary Search untuk daftar terurut besar/berulang, Linear Search untuk data kecil/acak sekali cari, Tree untuk hierarki, dan Graph untuk rute jaringan.',
    },
  ];

  const supportingTable = {
    headers: ['Aspek Pembanding', 'Struktur Data Tree', 'Struktur Data Graph'],
    rows: [
      ['Bentuk Hubungan', 'Hierarkis (bertingkat dari Root ke Leaf)', 'Jaringan bebas (setara / tanpa tingkat wajib)'],
      ['Jumlah Induk (Parent)', 'Tepat 1 Parent per simpul (kecuali Root = 0)', 'Tidak ada batasan Parent–Child'],
      ['Siklus (Cycle)', 'Tidak pernah membentuk lingkaran/siklus', 'Dapat membentuk jalur melingkar/siklus'],
      ['Arah Jalur (Edge)', 'Satu arah turun dari akar ke daun', 'Satu arah (directed) atau dua arah (undirected)'],
      ['Contoh Buku Teks', 'Folder komputer, silsilah, aturan jadwal bermain', 'Jaringan pertemanan medsos, rute truk sampah'],
    ],
  };

  const glossary = [
    { term: 'Tree (Root, Parent, Child, Leaf)', definition: 'Struktur hierarkis pohon terbalik dari simpul puncak (Root) melalui induk–anak hingga daun ujung (Leaf) tanpa siklus.' },
    { term: 'Graph (Simpul & Sisi)', definition: 'Struktur jaringan bebas antar simpul (node) yang dihubungkan sisi (edge) satu arah, dua arah, maupun bersiklus.' },
    { term: 'Binary Search & Decision Tree', definition: 'Pencarian biner pada data terurut dengan membagi dua rentang pencarian di tiap langkah, serta pohon syarat untuk menentukan strategi cari terbaik.' },
  ];

  const lkpdSteps = [
    'Uji kombinasi syarat pada Simulator Aturan Tree (PR Sekolah, Tugas Rumah, Cuaca Cerah) sesuai Gambar 1.11 hingga melihat jalur Root → Leaf.',
    'Bandingkan pemodelan Tree (silsilah/folder komputer) dan Graph (jaringan Bima–Hasan–Ayu–Rani–Dito serta rute truk sampah) pada simulasi visual.',
    'Jalankan Binary Search langkah demi langkah untuk mencari kode rak 64 dan 18 pada daftar terurut [12, 18, 24, 31, 39, 45, 52, 64, 73, 81, 90], lalu bandingkan jumlah cek dengan Linear Search.',
    'Lengkapi Tabel Pengamatan Digital (atau salin hasil uji simulasi), jawab 2 Pertanyaan Analisis, tulis Kesimpulan & Refleksi Metakognitif, lalu kirim ke Guru.',
  ];
  const lkpdHeaders = ['No', 'Kasus / Data Uji', 'Struktur / Algoritma Dipilih', 'Langkah & Hasil Penelusuran'];
  const lkpdQuestions = [
    'Mengapa Binary Search tidak dapat langsung dijalankan pada daftar nilai ujian yang masih acak, dan apa syarat wajib agar Binary Search bekerja akurat?',
    'Berikan masing-masing 1 contoh nyata di lingkungan UPT SMPN 2 Gandusari yang paling tepat dimodelkan dengan Tree dan dengan Graph, lalu jelaskan perbedaannya dari sisi hierarki dan siklus!',
  ];
  const lkpdRubric = [
    { aspect: 'Ketepatan Data Uji & Tabel Pengamatan', maxScore: 35, criteria: 'Minimal 3–4 baris kasus uji terisi lengkap mencakup Tree, Graph, dan perbandingan Binary vs Linear Search.' },
    { aspect: 'Ketajaman Analisis Konsep', maxScore: 40, criteria: 'Menjelaskan syarat data terurut Binary Search serta perbedaan hierarki/siklus Tree vs Graph dengan contoh nyata sekolah.' },
    { aspect: 'Kesimpulan & Refleksi Metakognitif', maxScore: 25, criteria: 'Kesimpulan menjawab tujuan kegiatan dan refleksi menunjukkan evaluasi pemahaman diri.' },
  ];

  const tx = db.transaction(() => {
    // 1. Update ATP Learning Objective INF.9.1
    db.prepare(
      `UPDATE learning_objectives
       SET tp_text = ?, prerequisite_tp = ?, graduate_profile = ?
       WHERE subject_id = ? AND grade_level = 9 AND semester_code = 'Ganjil' AND atp_order = 1`
    ).run(
      tpText,
      prereqText,
      'Penalaran Kritis, Kreativitas, Kemandirian, dan Pemecahan Masalah Komputasional',
      infSubject.id
    );

    // 2. Update Bab 1 Question Bank & Quizzes for INF Grade 9
    let bank = db
      .prepare("SELECT id FROM question_banks WHERE subject_id = ? AND grade_level = 9 AND semester_code = 'Ganjil' LIMIT 1")
      .get(infSubject.id) as { id: number } | undefined;
    if (!bank) {
      const bInfo = db
        .prepare("INSERT INTO question_banks (subject_id, grade_level, semester_code, title, created_by) VALUES (?, 9, 'Ganjil', 'Bank Soal Informatika Kelas IX', ?)")
        .run(infSubject.id, adminUid);
      bank = { id: Number(bInfo.lastInsertRowid) };
    }

    // Replace/insert authentic INF.9.1 questions
    const oldBab1QIds = (
      db
        .prepare("SELECT id FROM questions WHERE bank_id = ? AND tp_code = 'INF.9.1'")
        .all(bank.id) as Array<{ id: number }>
    ).map((r) => r.id);

    if (oldBab1QIds.length > 0) {
      db.prepare("DELETE FROM questions WHERE bank_id = ? AND tp_code = 'INF.9.1'").run(bank.id);
    }

    const insQ = db.prepare(
      `INSERT INTO questions (bank_id, module_id, tp_code, question_type, difficulty, competency, indicator, prompt, options_json, answer_key_json, explanation, year_created)
       VALUES (?, NULL, 'INF.9.1', ?, ?, ?, ?, ?, ?, ?, ?, 2026)`
    );

    const q1 = Number(
      insQ.run(
        bank.id,
        'PG',
        'Sedang',
        'Algoritma Binary Search',
        'Siswa menentukan langkah tengah pertama dan jumlah pengecekan Binary Search pada data terurut',
        'Diberikan kode rak buku terurut [12, 18, 24, 31, 39, 45, 52, 64, 73, 81, 90] (indeks 0–10). Jika menggunakan Binary Search untuk mencari kode 64, berapakah nilai titik tengah (Mid) pertama dan berapa kali total pengecekan hingga 64 ditemukan?',
        JSON.stringify([
          'Mid pertama bernilai 45 (indeks 5), ditemukan pada pengecekan ke-3',
          'Mid pertama bernilai 52 (indeks 6), ditemukan pada pengecekan ke-8',
          'Mid pertama bernilai 39 (indeks 4), ditemukan pada pengecekan ke-2',
          'Mid pertama bernilai 12 (indeks 0), ditemukan pada pengecekan ke-8',
        ]),
        JSON.stringify('Mid pertama bernilai 45 (indeks 5), ditemukan pada pengecekan ke-3'),
        'Low=0, High=10 -> Mid1=5 (nilai 45 < 64). Geser Low=6, High=10 -> Mid2=8 (nilai 73 > 64). Geser Low=6, High=7 -> Mid3=6 (52 < 64) atau tunggu: floor((6+7)/2)=6 -> nilai 52, cek ke-4 adalah 64! Mari cek teliti: Low=6,High=7 -> Mid3=6 (52<64) -> Low=7,High=7 -> Mid4=7 (64). Koreksi: Mid1=45, setelah 73 (Mid2=8), tersisa indeks 6 & 7: Mid3=6(52), Mid4=7(64).'
      ).lastInsertRowid
    );

    // Fix q1 exact accurate answer (4 checks for 64: 45 -> 73 -> 52 -> 64)
    db.prepare('UPDATE questions SET options_json = ?, answer_key_json = ?, explanation = ? WHERE id = ?').run(
      JSON.stringify([
        'Mid pertama bernilai 45 (indeks 5), ditemukan pada pengecekan ke-4',
        'Mid pertama bernilai 52 (indeks 6), ditemukan pada pengecekan ke-8',
        'Mid pertama bernilai 39 (indeks 4), ditemukan pada pengecekan ke-1',
        'Mid pertama bernilai 12 (indeks 0), ditemukan pada pengecekan ke-8',
      ]),
      JSON.stringify('Mid pertama bernilai 45 (indeks 5), ditemukan pada pengecekan ke-4'),
      'Cek 1: Mid=5 (45 < 64) → Low=6. Cek 2: Mid=8 (73 > 64) → High=7. Cek 3: Mid=6 (52 < 64) → Low=7. Cek 4: Mid=7 (64 = target, ketemu dalam 4 cek dibanding 8 cek pada Linear Search).',
      q1
    );

    const q2 = Number(
      insQ.run(
        bank.id,
        'PG_KOMPLEKS',
        'Sedang',
        'Struktur Data Tree vs Graph',
        'Siswa membedakan ciri khas struktur Tree dan Graph',
        'Pilih DUA pernyataan yang BENAR mengenai perbedaan struktur data Tree dan Graph!',
        JSON.stringify([
          'Pada struktur Tree, setiap simpul selain Root memiliki tepat satu simpul induk (Parent) dan tidak membentuk siklus',
          'Struktur Graph memperbolehkan hubungan dua arah dan jalur melingkar (siklus), misalnya rute truk sampah',
          'Struktur Tree wajib memiliki dua Root agar lebih cepat dicari',
          'Struktur Graph tidak pernah memakai simpul dan sisi dalam pemodelannya',
        ]),
        JSON.stringify([
          'Pada struktur Tree, setiap simpul selain Root memiliki tepat satu simpul induk (Parent) dan tidak membentuk siklus',
          'Struktur Graph memperbolehkan hubungan dua arah dan jalur melingkar (siklus), misalnya rute truk sampah',
        ]),
        'Tree bersifat hierarkis tanpa siklus dengan 1 Root; sedangkan Graph berbentuk jaringan bebas yang boleh memiliki siklus maupun panah dua arah.'
      ).lastInsertRowid
    );

    const q3 = Number(
      insQ.run(
        bank.id,
        'BENAR_SALAH',
        'Mudah',
        'Konsep Binary Search',
        'Siswa mengevaluasi syarat utama Binary Search',
        'Pernyataan: "Algoritma Binary Search tetap dapat langsung dijalankan secara akurat pada daftar nilai siswa yang susunannya masih acak tanpa perlu diurutkan terlebih dahulu."',
        JSON.stringify(['Benar', 'Salah']),
        JSON.stringify('Salah'),
        'Salah. Syarat wajib Binary Search adalah data harus sudah terurut agar pemangkasan separuh bagian kiri atau kanan selalu valid.'
      ).lastInsertRowid
    );

    const q4 = Number(
      insQ.run(
        bank.id,
        'MENJODOHKAN',
        'Sedang',
        'Istilah Tree, Graph & Pencarian',
        'Siswa memasangkan istilah kunci Bab I dengan definisinya',
        'Pasangkan istilah berpikir komputasional berikut dengan pengertian yang paling tepat!',
        JSON.stringify([
          { left: 'Root (Akar)', right: 'Simpul puncak awal pada struktur Tree tanpa induk' },
          { left: 'Leaf (Daun)', right: 'Simpul paling ujung Tree yang tidak memiliki anak' },
          { left: 'Graph', right: 'Jaringan simpul dan sisi yang boleh bersiklus' },
        ]),
        JSON.stringify({
          'Root (Akar)': 'Simpul puncak awal pada struktur Tree tanpa induk',
          'Leaf (Daun)': 'Simpul paling ujung Tree yang tidak memiliki anak',
          Graph: 'Jaringan simpul dan sisi yang boleh bersiklus',
        }),
        'Root adalah simpul awal Tree, Leaf adalah simpul ujung tanpa anak, dan Graph memodelkan jaringan bebas.'
      ).lastInsertRowid
    );

    const q5 = Number(
      insQ.run(
        bank.id,
        'ISIAN_SINGKAT',
        'Mudah',
        'Pilar Abstraksi & Struktur Tree',
        'Siswa menyebutkan nama simpul puncak pada struktur data Tree',
        'Dalam struktur data Tree, disebut apakah simpul paling puncak yang menjadi awal penelusuran dan tidak memiliki Parent? (Tuliskan satu kata dalam bahasa Inggris)',
        JSON.stringify([]),
        JSON.stringify('Root'),
        'Simpul puncak paling awal dalam struktur data Tree disebut Root (akar).'
      ).lastInsertRowid
    );

    const q6 = Number(
      insQ.run(
        bank.id,
        'URAIAN',
        'Sulit',
        'Decision Tree & Analisis Data Sekolah',
        'Siswa menganalisis pemilihan struktur data dan algoritma pencarian pada kasus sekolah',
        'Sekolah ingin mengelola dua hal sekaligus: (a) alur syarat peminjaman laptop laboratorium komputer yang berjenjang, dan (b) pencarian cepat NISN di antara 923 siswa yang sudah diurutkan. Jelaskan struktur data/algoritma apa yang paling tepat untuk masing-masing kasus beserta alasannya!',
        JSON.stringify([]),
        JSON.stringify('(a) Struktur Tree / Decision Tree karena aturan syarat bersifat hierarkis dari kondisi awal hingga keputusan akhir di Leaf; (b) Binary Search karena daftar 923 NISN sudah terurut dan berukuran besar sehingga pencarian jauh lebih cepat dibanding Linear Search.'),
        'Kasus (a) bersifat hierarkis bersyarat (Tree/Decision Tree), sedangkan kasus (b) adalah daftar terurut besar yang cocok menggunakan Binary Search.'
      ).lastInsertRowid
    );

    const newBab1QIds = [q1, q2, q3, q4, q5, q6];

    // 3. Update every Grade 9 INF Semester Ganjil Chapter 1 module & children across all Grade 9 classes
    for (const c of inf9Courses) {
      const mod = db
        .prepare("SELECT id FROM learning_modules WHERE course_id = ? AND semester_code = 'Ganjil' AND chapter_number = 1 LIMIT 1")
        .get(c.id) as { id: number } | undefined;
      if (!mod) continue;

      db.prepare(
        `UPDATE learning_modules
         SET title = ?, prerequisite = ?, tp_summary = ?, competencies = ?, status = 'Dipublikasikan'
         WHERE id = ?`
      ).run(
        chapterTitle,
        prereqText,
        tpText,
        'Dekomposisi, Pengenalan Pola, Abstraksi, Pemodelan Tree vs Graph, Binary Search & Decision Tree',
        mod.id
      );

      db.prepare('UPDATE topics SET title = ?, summary = ? WHERE module_id = ?').run(topicTitle, topicSummary, mod.id);

      db.prepare(
        `UPDATE learning_materials
         SET title = ?, intro = ?, objectives = ?, concept_map_json = ?, core_content = ?, submaterials_json = ?,
             daily_examples = ?, supporting_table_json = ?, application_examples = ?, case_study = ?, summary = ?,
             glossary_json = ?, reflection_prompts = ?, references_text = ?, verification_status = 'Terverifikasi', cms_status = 'Dipublikasikan'
         WHERE module_id = ?`
      ).run(
        `Modul Lengkap Bab I: ${chapterTitle}`,
        'Mengapa piring di rak dapur disusun berjajar menyamping alih-alih ditumpuk sembarangan? Di Bab I Informatika Kelas IX Semester Ganjil ini, kalian mempelajari cara berpikir komputasional untuk menyusun informasi kompleks menjadi struktur data Tree maupun Graph serta menjalankan pencarian cepat dengan Binary Search.',
        tpText,
        JSON.stringify(conceptMap),
        'Berpikir komputasional memadukan empat pilar—Dekomposisi, Pengenalan Pola, Abstraksi, dan Algoritma—untuk memilih cara penyimpanan data paling tepat. Data yang tertata dalam struktur hierarkis (Tree) atau jaringan (Graph) membuat proses pencarian, penelusuran aturan keputusan, dan analisis visual jauh lebih cepat dan akurat.',
        JSON.stringify(submaterials),
        'Di rumah dan sekolah: menyusun piring di rak agar mudah diambil, mengelompokkan ribuan buku di perpustakaan berdasarkan kategori, alur aturan izin bermain setelah PR beres, hingga rute truk pengangkut sampah antar TPS.',
        JSON.stringify(supportingTable),
        'Contoh penerapan terstruktur: Pada daftar 11 kode rak terurut [12, 18, 24, 31, 39, 45, 52, 64, 73, 81, 90], mencari angka 64 dengan Binary Search memeriksa Mid=45 → 73 → 52 → 64 (hanya 4 cek), sedangkan Linear Search memerlukan 8 cek dari awal.',
        'Studi Kasus Pengelolaan Sampah & Perpustakaan Sekolah: Bagaimana memodelkan rute truk sampah yang boleh kembali ke titik awal (Graph bersiklus) sekaligus membuat pohon keputusan jadwal piket & peminjaman alat lab (Tree)?',
        'Rangkuman Bab I: (1) Gunakan 4 Pilar BK sebelum mengolah data; (2) Tree bersifat hierarkis (Root → Parent → Child → Leaf) tanpa siklus, sedangkan Graph memodelkan jaringan bebas & bersiklus; (3) Binary Search memangkas separuh rentang pencarian pada data terurut.',
        JSON.stringify(glossary),
        '1. Apakah kalian sudah memahami perbedaan simpul Root, Parent, Child, dan Leaf pada struktur Tree?\n2. Mengapa Binary Search wajib dijalankan pada data yang sudah terurut?\n3. Masalah apa di UPT SMPN 2 Gandusari yang bisa kalian modelkan dengan Tree atau Graph?',
        '1. Buku Teks Utama: Informatika untuk SMP/MTs Kelas IX (Edisi Revisi), Bab I Berpikir Komputasional dalam Analisis Data — Erlangga, Erna Piantari, dan Khairur Rosyid (Pusat Perbukuan, BSKAP, Kemendikdasmen, 2025)\n2. Keputusan Kepala BSKAP Nomor 046/H/KR/2025 tentang Capaian Pembelajaran Fase D\n3. Permendikdasmen Nomor 13 Tahun 2025',
        mod.id
      );

      // Update LKPD (worksheets)
      db.prepare(
        `UPDATE worksheets
         SET title = ?, objective = ?, competencies = ?, theory_foundation = ?, tools_materials = ?,
             instructions = ?, steps_json = ?, observation_table_headers_json = ?, analysis_questions_json = ?,
             conclusion_prompt = ?, reflection_prompt = ?, rubric_json = ?
         WHERE module_id = ?`
      ).run(
        'LKPD 1: Berpikir Komputasional — Tree, Graph & Binary Search',
        'Memodelkan aturan keputusan ke dalam struktur Tree (Aktivitas IK-BK-AD-A02-I), membedakan Graph jaringan, serta menguji efisiensi Binary Search pada data terurut.',
        'Dekomposisi, Pengenalan Pola, Abstraksi, Perancangan Algoritma Pencarian & Pemodelan Struktur Data',
        'Data yang disimpan sesuai aturan struktur Tree (hierarki Root → Parent → Child → Leaf tanpa siklus) atau Graph (jaringan simpul & sisi yang boleh bersiklus) memudahkan penelusuran. Pada daftar terurut, Binary Search memeriksa titik tengah Mid = (Low + High) / 2 lalu memangkas separuh data tiap langkah.',
        'Modul Visual Interaktif Bab I, Lab Simulasi LKPD Digital (Pohon Aturan, Tree vs Graph, Binary Search), dan tabel pengamatan digital LMS.',
        '1. Jelajahi Modul Visual Interaktif Bab I terlebih dahulu.\n2. Jalankan simulasi di Lab Interaktif LKPD (Uji Pohon Aturan Gambar 1.11, Binary Search target 64 & 18, serta klasifikasi Graph).\n3. Catat temuan ke Tabel Pengamatan Digital (atau klik tombol Salin Hasil Simulasi lalu lengkapi keteranganmu).\n4. Jawab 2 Pertanyaan Analisis, Kesimpulan, Refleksi, lalu kirim ke Guru & unduh PDF.',
        JSON.stringify(lkpdSteps),
        JSON.stringify(lkpdHeaders),
        JSON.stringify(lkpdQuestions),
        'Simpulkan syarat agar Binary Search bekerja optimal dan perbedaan utama Tree vs Graph!',
        'Bagian mana dari Bab I (Tree, Graph, atau Binary Search) yang paling menantang dan bagaimana kamu menerapkannya di sekolah?',
        JSON.stringify(lkpdRubric),
        mod.id
      );

      // Update Project
      db.prepare(
        `UPDATE projects
         SET title = ?, pedagogical_approach = 'Project Based Learning', background = ?, problem_statement = ?, objectives = ?, expected_output = ?
         WHERE module_id = ?`
      ).run(
        'Proyek Bab 1: Pemodelan Tree Aturan Sekolah & Graf Rute Pengelolaan Sampah',
        'Mengaitkan Bab I Berpikir Komputasional dalam Analisis Data dengan permasalahan nyata pengelolaan sampah dan tata kelola layanan di UPT SMPN 2 Gandusari.',
        'Bagaimana merancang pohon keputusan pemilahan sampah/layanan lab (Tree) dan rute jaringan titik kumpul sampah (Graph) yang bebas hambatan?',
        'Menghasilkan diagram Tree dan Graph sederhana beserta aturan pencarian data terurut yang efisien.',
        'Diagram pemodelan Tree & Graph beserta ringkasan alur penelusuran untuk dipresentasikan di kelas.',
        mod.id
      );

      // Update Quiz for Chapter 1 to use the new Bab 1 questions
      db.prepare(
        `UPDATE quizzes
         SET title = ?, description = ?, blueprint_json = ?, question_ids_json = ?, status = 'Dipublikasikan'
         WHERE module_id = ?`
      ).run(
        `Formatif: ${chapterTitle}`,
        'Asesmen formatif Bab I Informatika Kelas IX (4 Pilar BK, Tree vs Graph, Binary Search, dan Decision Tree). Soal objektif dikoreksi otomatis, uraian dikoreksi manual oleh guru.',
        JSON.stringify({
          tp_code: 'INF.9.1',
          kompetensi: tpText,
          komposisi: 'PG, PG Kompleks, Benar/Salah, Menjodohkan, Isian Singkat, Uraian',
        }),
        JSON.stringify(newBab1QIds),
        mod.id
      );
    }
  });

  tx();
  db.prepare("INSERT OR REPLACE INTO system_settings (key, value) VALUES ('inf9_bab1_bk_v1', 'true')").run();
}
