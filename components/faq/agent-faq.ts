export type FAQEntry = { category: string; question: string; answer: string; page?: string; steps?: string[]; note?: string }

export const agentFaq: FAQEntry[] = [
  {
    "category": "Akun & Akses",
    "question": "Bagaimana cara login ke CRL Field App?",
    "answer": "Buka aplikasi melalui browser lalu masuk menggunakan akun Agent yang telah diaktifkan. Gunakan email yang sesuai dengan data Agent."
  },
  {
    "category": "Akun & Akses",
    "question": "Apakah aplikasi dapat digunakan melalui smartphone?",
    "answer": "Ya. Gunakan browser terbaru dan aktifkan izin kamera serta lokasi ketika diperlukan untuk aktivitas lapangan."
  },
  {
    "category": "Akun & Akses",
    "question": "Mengapa saya tidak bisa login?",
    "answer": "Periksa email, status aktif akun, koneksi, dan sesi login. Bila tetap gagal, hubungi Circle Lead atau Superadmin."
  },
  {
    "category": "Akun & Akses",
    "question": "Bagaimana jika saya lupa akses akun atau email?",
    "answer": "Hubungi Circle Lead untuk pemeriksaan akses. Jangan memakai akun orang lain."
  },
  {
    "category": "Akun & Akses",
    "question": "Bolehkah saya memakai akun Agent lain?",
    "answer": "Tidak. Setiap aktivitas harus tercatat dengan identitas Agent yang melakukan pekerjaan."
  },
  {
    "category": "Akun & Akses",
    "question": "Mengapa data tidak muncul setelah login?",
    "answer": "Periksa internet, filter, dan refresh halaman. Eskalasi jika data yang seharusnya tersedia masih tidak muncul."
  },
  {
    "category": "Akun & Akses",
    "question": "Apakah saya dapat melihat pelanggan milik Agent lain?",
    "answer": "Hanya pelanggan dalam cakupan penugasan dan izin akses Anda yang dapat ditampilkan."
  },
  {
    "category": "Akun & Akses",
    "question": "Mengapa perlu logout setelah bekerja?",
    "answer": "Logout mencegah orang lain mengakses data pelanggan melalui perangkat Anda."
  },
  {
    "category": "Customers & Data Pelanggan",
    "question": "Apa fungsi halaman Customers?",
    "answer": "Menampilkan daftar penugasan, identitas pelanggan, status pembayaran, alamat, prioritas, dan akses tindak lanjut CRL."
  },
  {
    "category": "Customers & Data Pelanggan",
    "question": "Apa beda Customer ID dan CRL ID?",
    "answer": "Customer ID mengidentifikasi pelanggan; CRL ID mengidentifikasi kasus CRL dan aktivitas yang terkait."
  },
  {
    "category": "Customers & Data Pelanggan",
    "question": "Bagaimana jika data pelanggan tidak lengkap?",
    "answer": "Jangan menebak. Catat temuan yang terverifikasi dan laporkan ke Circle Lead bila perlu koreksi."
  },
  {
    "category": "Customers & Data Pelanggan",
    "question": "Mengapa pelanggan sebelumnya muncul tetapi sekarang hilang?",
    "answer": "Bisa karena filter, perubahan assignment, case month, atau sinkronisasi. Periksa ulang dan minta pengecekan assignment."
  },
  {
    "category": "Customers & Data Pelanggan",
    "question": "Apa arti Priority P1 sampai P5?",
    "answer": "Indikator prioritas untuk mengurutkan tindak lanjut berdasarkan aturan program. Gunakan nilai terbaru yang tampil."
  },
  {
    "category": "Customers & Data Pelanggan",
    "question": "Apakah Priority pelanggan dapat berubah?",
    "answer": "Ya. Prioritas dapat berubah karena sinkronisasi data atau perubahan kebijakan program."
  },
  {
    "category": "Customers & Data Pelanggan",
    "question": "Apa arti Days Left to Churn?",
    "answer": "Estimasi jumlah hari menuju perkiraan tanggal churn menurut perhitungan sistem, bukan jaminan perubahan status."
  },
  {
    "category": "Customers & Data Pelanggan",
    "question": "Apa yang dilakukan jika nomor pelanggan salah?",
    "answer": "Catat nomor baru hanya jika berhasil diverifikasi dan form mengizinkan, atau laporkan pembaruan kepada Superadmin."
  },
  {
    "category": "Customers & Data Pelanggan",
    "question": "Bagaimana jika pelanggan mengaku sudah bayar tetapi sistem masih Unpaid?",
    "answer": "Catat informasi pelanggan, jangan ubah pembayaran menjadi Paid tanpa konfirmasi pada sumber pembayaran."
  },
  {
    "category": "Customers & Data Pelanggan",
    "question": "Apakah pelanggan yang pernah dikunjungi masih boleh ditindaklanjuti?",
    "answer": "Ya. Kunjungan ulang dan follow-up dapat dicatat apabila benar-benar dilakukan dan pelanggan masih dalam penugasan."
  },
  {
    "category": "Customers & Data Pelanggan",
    "question": "Apa tindakan jika pelanggan sudah pindah alamat?",
    "answer": "Catat hasil kunjungan dan informasi yang terverifikasi. Jangan memilih Bertemu Pelanggan jika hanya bertemu pihak lain."
  },
  {
    "category": "Pre-Visit",
    "question": "Apa itu Pre-Visit?",
    "answer": "Kontak awal untuk memastikan informasi pelanggan, mengidentifikasi kendala, dan menentukan tindak lanjut."
  },
  {
    "category": "Pre-Visit",
    "question": "Bagaimana melakukan Pre-Visit?",
    "answer": "Pilih pelanggan, buka form Pre-Visit, lakukan kontak, isi hasil sebenarnya, lalu simpan dan pastikan tercatat."
  },
  {
    "category": "Pre-Visit",
    "question": "Apa beda Phone Contacted dan Contact Confirmed?",
    "answer": "Phone Contacted mencatat upaya/kontak melalui telepon; Contact Confirmed menandakan keberhasilan konfirmasi. Telepon berdering saja bukan kontak berhasil."
  },
  {
    "category": "Pre-Visit",
    "question": "Apa jika pelanggan tidak menjawab telepon?",
    "answer": "Pilih Unable to Contact, simpan aktivitas, lalu lanjutkan follow-up atau Direct Visit sesuai alur."
  },
  {
    "category": "Pre-Visit",
    "question": "Bagaimana jika telepon dijawab orang lain?",
    "answer": "Catat kondisi sebenarnya; jangan menganggap pelanggan sudah terhubung tanpa verifikasi."
  },
  {
    "category": "Pre-Visit",
    "question": "Apa beda Ready for Visit dan Direct Visit?",
    "answer": "Ready for Visit menandakan proses siap dilanjutkan; Direct Visit berarti Agent melanjutkan kunjungan langsung sesuai alur operasional."
  },
  {
    "category": "Pre-Visit",
    "question": "Bolehkah langsung Field Visit meski telepon tidak tersambung?",
    "answer": "Ya, jika pilihan Direct Visit tersedia dan sesuai arahan Circle Lead."
  },
  {
    "category": "Pre-Visit",
    "question": "Bagaimana jika pelanggan meminta dihubungi kembali?",
    "answer": "Catat permintaan dan jadwal follow-up bila tersedia, lalu tindak lanjuti sesuai komitmen."
  },
  {
    "category": "Pre-Visit",
    "question": "Bagaimana jika pelanggan menolak kunjungan?",
    "answer": "Catat penolakan dan jangan menandai persetujuan yang tidak pernah diberikan."
  },
  {
    "category": "Pre-Visit",
    "question": "Apakah Pre-Visit gagal tetap dicatat?",
    "answer": "Ya. Kegagalan kontak tetap merupakan aktivitas yang perlu dicatat dengan status sebenarnya."
  },
  {
    "category": "Pre-Visit",
    "question": "Bisakah Pre-Visit dilakukan berkali-kali?",
    "answer": "Follow-up dapat dicatat bila alur aplikasi dan ketentuan penugasan mengizinkan."
  },
  {
    "category": "Pre-Visit",
    "question": "Apakah Pre-Visit otomatis dihitung Save by CRL?",
    "answer": "Tidak. Save by CRL memerlukan pembayaran setelah kontak yang memenuhi syarat."
  },
  {
    "category": "Field Visit",
    "question": "Apa tujuan Field Visit?",
    "answer": "Tindak lanjut langsung untuk memahami kendala pelanggan dan mengupayakan recovery."
  },
  {
    "category": "Field Visit",
    "question": "Bagaimana mencatat Field Visit?",
    "answer": "Pilih pelanggan, isi hasil kunjungan dan percakapan, lengkapi GPS/foto yang disyaratkan, lalu simpan."
  },
  {
    "category": "Field Visit",
    "question": "Apa beda kunjungan berhasil dan tidak berhasil?",
    "answer": "Status menggambarkan hasil nyata: bertemu pelanggan, pelanggan tidak ada, alamat tidak ditemukan, atau kondisi lain."
  },
  {
    "category": "Field Visit",
    "question": "Kapan memilih Bertemu dengan Pelanggan?",
    "answer": "Hanya saat Agent benar-benar bertemu atau berinteraksi langsung dengan pelanggan yang dituju."
  },
  {
    "category": "Field Visit",
    "question": "Bagaimana jika pelanggan tidak ada di alamat?",
    "answer": "Pilih Pelanggan tidak ada di tempat dan jangan mengklaim telah bertemu pelanggan."
  },
  {
    "category": "Field Visit",
    "question": "Bagaimana jika alamat tidak ditemukan?",
    "answer": "Catat Alamat tidak ditemukan beserta informasi pendukung yang terverifikasi."
  },
  {
    "category": "Field Visit",
    "question": "Apa itu Promise-to-Pay (PTP)?",
    "answer": "Komitmen pelanggan untuk membayar. PTP bukan konfirmasi bahwa pembayaran telah dilakukan."
  },
  {
    "category": "Field Visit",
    "question": "Bagaimana mencatat PTP?",
    "answer": "Pilih hasil percakapan Promise-to-Pay dan isi tanggal rencana pembayaran jika tersedia."
  },
  {
    "category": "Field Visit",
    "question": "Bagaimana jika pelanggan ingkar PTP?",
    "answer": "Catat hasil follow-up berikutnya dan jangan mengubah status pembayaran secara manual tanpa bukti."
  },
  {
    "category": "Field Visit",
    "question": "Bagaimana jika pelanggan menolak layanan?",
    "answer": "Pilih hasil penolakan yang sesuai dan tuliskan alasan secara objektif bila tersedia."
  },
  {
    "category": "Field Visit",
    "question": "Bagaimana jika pelanggan masih mempertimbangkan?",
    "answer": "Pilih Masih mempertimbangkan; jangan mencatat PTP tanpa komitmen pelanggan."
  },
  {
    "category": "Field Visit",
    "question": "Apakah kunjungan ulang diperbolehkan?",
    "answer": "Ya, catat setiap kunjungan yang benar-benar dilakukan sebagai aktivitas tersendiri."
  },
  {
    "category": "Field Visit",
    "question": "Mengapa Total Visits lebih banyak dari Unique Visited?",
    "answer": "Total Visits termasuk kunjungan berulang; Unique Visited menghitung pelanggan unik."
  },
  {
    "category": "Field Visit",
    "question": "Apakah foto wajib saat Field Visit?",
    "answer": "Lengkapi foto sesuai ketentuan form dan gunakan bukti dari aktivitas kunjungan sebenarnya."
  },
  {
    "category": "Field Visit",
    "question": "Apakah boleh memakai foto dari galeri?",
    "answer": "Ikuti persyaratan form. Jika kamera langsung diwajibkan, gunakan kamera ketika aktivitas berlangsung."
  },
  {
    "category": "Field Visit",
    "question": "Mengapa foto berisi tanggal dan koordinat?",
    "answer": "Timestamp dan GPS adalah bukti pendukung untuk verifikasi aktivitas."
  },
  {
    "category": "Field Visit",
    "question": "Bagaimana jika GPS jauh dari alamat pelanggan?",
    "answer": "Periksa akurasi perangkat dan izin lokasi. Jangan memanipulasi koordinat; laporkan kendala teknis."
  },
  {
    "category": "Attendance, On Duty & GPS",
    "question": "Apa fungsi Attendance?",
    "answer": "Mencatat Check-In dan Check-Out kerja Agent."
  },
  {
    "category": "Attendance, On Duty & GPS",
    "question": "Kapan melakukan Check-In?",
    "answer": "Saat mulai aktivitas kerja sesuai jadwal dan ketentuan operasional."
  },
  {
    "category": "Attendance, On Duty & GPS",
    "question": "Kapan melakukan Check-Out?",
    "answer": "Saat aktivitas kerja berakhir sesuai ketentuan yang berlaku."
  },
  {
    "category": "Attendance, On Duty & GPS",
    "question": "Apa arti On Duty?",
    "answer": "Status bahwa Agent sedang menjalankan aktivitas kerja berdasarkan catatan aplikasi."
  },
  {
    "category": "Attendance, On Duty & GPS",
    "question": "Apakah izin lokasi harus aktif saat bekerja?",
    "answer": "Aktifkan izin lokasi saat dibutuhkan fitur tracking dan kunjungan sesuai kebijakan operasional."
  },
  {
    "category": "Attendance, On Duty & GPS",
    "question": "Seberapa sering GPS dicatat?",
    "answer": "Pelacakan dapat mengambil lokasi sekitar setiap 30 menit saat aktif. Keberhasilan bergantung pada perangkat, browser, dan jaringan."
  },
  {
    "category": "Attendance, On Duty & GPS",
    "question": "Mengapa GPS saya tidak tercatat?",
    "answer": "Periksa izin lokasi, koneksi internet, GPS, serta pembatasan aplikasi di latar belakang."
  },
  {
    "category": "Attendance, On Duty & GPS",
    "question": "Apakah GPS tetap berjalan saat browser ditutup?",
    "answer": "Jangan mengasumsikan demikian. Browser atau sistem operasi dapat menghentikan pelacakan di latar belakang."
  },
  {
    "category": "Attendance, On Duty & GPS",
    "question": "Apa akibat lupa Check-Out?",
    "answer": "Laporan dapat menunjukkan Missing Checkout. Segera informasikan kepada Circle Lead."
  },
  {
    "category": "Attendance, On Duty & GPS",
    "question": "Apakah Check-In otomatis dihitung Visit?",
    "answer": "Tidak. Attendance dan aktivitas pelanggan merupakan catatan yang terpisah."
  },
  {
    "category": "Attendance, On Duty & GPS",
    "question": "Apakah Superadmin dapat melihat lokasi saya?",
    "answer": "Data GPS yang tersimpan dapat dilihat oleh Superadmin yang memiliki hak akses sesuai Circle."
  },
  {
    "category": "Payment, Recovery & Re-engagement",
    "question": "Apa beda Paid, Unpaid, dan PTP?",
    "answer": "Paid berarti lunas terkonfirmasi; Unpaid belum lunas terkonfirmasi; PTP adalah janji membayar."
  },
  {
    "category": "Payment, Recovery & Re-engagement",
    "question": "Bagaimana jika pelanggan membayar setelah kunjungan?",
    "answer": "Status akan diperbarui mengikuti data pembayaran dan proses sinkronisasi."
  },
  {
    "category": "Payment, Recovery & Re-engagement",
    "question": "Mengapa pelanggan yang dikunjungi tidak otomatis masuk Save by CRL?",
    "answer": "Save by CRL membutuhkan pembayaran setelah interaksi CRL yang memenuhi syarat, bukan sekadar kedatangan ke alamat."
  },
  {
    "category": "Payment, Recovery & Re-engagement",
    "question": "Apakah setiap pembayaran dihitung hasil kerja CRL?",
    "answer": "Tidak. Pembayaran sebelum kontak atau tanpa kontak yang memenuhi syarat bukan Save by CRL."
  },
  {
    "category": "Payment, Recovery & Re-engagement",
    "question": "Apa itu Re-engagement?",
    "answer": "Tindak lanjut untuk pelanggan yang masuk populasi pemulihan ulang sesuai kriteria program."
  },
  {
    "category": "Payment, Recovery & Re-engagement",
    "question": "Mengapa pelanggan Re-engagement berbeda dari Customers biasa?",
    "answer": "Kriteria Re-engagement dan periode penanganannya dapat berbeda dari daftar kasus aktif biasa."
  },
  {
    "category": "Payment, Recovery & Re-engagement",
    "question": "Mengapa pelanggan keluar dari Re-engagement?",
    "answer": "Bisa karena perubahan status Paid, Terminated, atau tidak lagi memenuhi ketentuan."
  },
  {
    "category": "Route & Troubleshooting",
    "question": "Apa fungsi halaman Route?",
    "answer": "Membantu Agent melihat pin lokasi pelanggan dan merencanakan urutan kunjungan."
  },
  {
    "category": "Route & Troubleshooting",
    "question": "Bisakah pin pelanggan dibuka?",
    "answer": "Pin yang tersedia dapat dipilih untuk melihat informasi lokasi pelanggan."
  },
  {
    "category": "Route & Troubleshooting",
    "question": "Bagaimana jika titik peta tidak sesuai alamat?",
    "answer": "Bandingkan alamat dan koordinat lalu laporkan ketidaksesuaian."
  },
  {
    "category": "Route & Troubleshooting",
    "question": "Apakah Route otomatis menentukan prioritas?",
    "answer": "Tidak. Pertimbangkan Priority, jarak, janji temu, dan arahan Circle Lead."
  },
  {
    "category": "Route & Troubleshooting",
    "question": "Mengapa loading tidak selesai?",
    "answer": "Periksa koneksi dan coba refresh. Jika berulang, catat halaman dan pesan error."
  },
  {
    "category": "Route & Troubleshooting",
    "question": "Bagaimana jika Submit tidak merespons?",
    "answer": "Periksa indikator loading sebelum menekan ulang agar tidak membuat data ganda."
  },
  {
    "category": "Route & Troubleshooting",
    "question": "Bagaimana jika Visit gagal disimpan?",
    "answer": "Periksa kolom wajib, GPS, foto, dan jaringan. Catat pesan error untuk dukungan teknis."
  },
  {
    "category": "Route & Troubleshooting",
    "question": "Mengapa foto gagal diunggah?",
    "answer": "Periksa izin kamera/file, ukuran file, dan jaringan."
  },
  {
    "category": "Route & Troubleshooting",
    "question": "Perlukah mengisi ulang form setelah error?",
    "answer": "Periksa riwayat dahulu untuk memastikan data belum tersimpan."
  },
  {
    "category": "Route & Troubleshooting",
    "question": "Bagaimana jika ada aktivitas ganda?",
    "answer": "Laporkan CRL ID serta waktu aktivitas ke Circle Lead."
  },
  {
    "category": "Route & Troubleshooting",
    "question": "Mengapa tampilan berubah setelah update?",
    "answer": "Fitur dan antarmuka dapat diperbarui. Refresh browser untuk mengambil versi terbaru."
  },
  {
    "category": "Route & Troubleshooting",
    "question": "Bagaimana melaporkan bug?",
    "answer": "Sertakan halaman, waktu, langkah kejadian, error, screenshot, dan CRL ID bila terkait pelanggan."
  }
]
