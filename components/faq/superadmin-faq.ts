import type { FAQEntry } from './agent-faq'

export const superadminFaq: FAQEntry[] = [
  {
    "category": "Role & Circle Access",
    "question": "Apa beda National Superadmin dan Circle Superadmin?",
    "answer": "National memiliki cakupan lintas Circle; Circle Superadmin hanya mengelola Agent dan data dalam Circle yang ditugaskan."
  },
  {
    "category": "Role & Circle Access",
    "question": "Circle apa saja dalam CRL?",
    "answer": "Cakupan operasional utama meliputi JAYA, JAVA, dan SUMATRA beserta wilayah yang dipetakan."
  },
  {
    "category": "Role & Circle Access",
    "question": "Bolehkah Circle Superadmin mengelola Agent Circle lain?",
    "answer": "Tidak. Hak akses dibatasi oleh pemetaan Circle akun yang aktif."
  },
  {
    "category": "Role & Circle Access",
    "question": "Apakah National dapat melihat seluruh Circle?",
    "answer": "Ya, sesuai akses National dan fitur pelaporan yang tersedia."
  },
  {
    "category": "Role & Circle Access",
    "question": "Mengapa Circle Superadmin hanya melihat sebagian Agent?",
    "answer": "Daftar mengikuti Circle, status aktif, dan filter yang sedang digunakan."
  },
  {
    "category": "Role & Circle Access",
    "question": "Bagaimana jika pemetaan Circle salah?",
    "answer": "Periksa Circle ID, Region dan akun melalui pihak berwenang sebelum mengubah pemetaan."
  },
  {
    "category": "Agent Management",
    "question": "Bagaimana menambahkan Agent?",
    "answer": "Buka Agents, pilih tambah Agent, masukkan nama, email, role, wilayah, lalu simpan dan periksa status aktif."
  },
  {
    "category": "Agent Management",
    "question": "Apa yang harus dicek saat menambahkan Agent?",
    "answer": "Periksa email unik, nama, role, status, Circle, Region, Territory, dan kontak yang diperlukan."
  },
  {
    "category": "Agent Management",
    "question": "Mengapa pilihan Role tidak tampil?",
    "answer": "Periksa hak akses, refresh halaman, dan laporkan masalah jika dropdown tetap tidak berfungsi."
  },
  {
    "category": "Agent Management",
    "question": "Bagaimana cara menonaktifkan akun Agent yang resign?",
    "answer": "Akun Agent yang sudah resign dapat dinonaktifkan melalui halaman Edit Agent. Berikut langkah-langkahnya:",
    "page": "Superadmin → Agents → Edit Agent",
    "steps": [
      "Login menggunakan akun Superadmin, lalu buka menu Agents.",
      "Cari nama atau email Agent yang sudah resign.",
      "Klik nama Agent atau tombol Edit untuk membuka halaman Edit Agent.",
      "Pada bagian status akun, nonaktifkan pilihan Active.",
      "Klik Save Changes untuk menyimpan perubahan.",
      "Kembali ke halaman Agents dan pastikan status Agent berubah menjadi Inactive."
    ],
    "note": "Sebelum menonaktifkan akun, periksa pelanggan yang masih ditugaskan. Lakukan reassignment untuk pelanggan yang memenuhi ketentuan apabila diperlukan. Menonaktifkan Agent tidak otomatis memindahkan pelanggan, dan riwayat aktivitas sebelumnya tetap disimpan."
  },
  {
    "category": "Agent Management",
    "question": "Bagaimana jika Agent pindah Territory?",
    "answer": "Ubah pemetaan yang berwenang, periksa pelanggan berjalan, lalu verifikasi assignment di aplikasi dan database."
  },
  {
    "category": "Agent Management",
    "question": "Mengapa Territory baru tidak memindahkan semua pelanggan?",
    "answer": "Pemetaan Territory dan riwayat assignment terpisah; transfer tidak otomatis mencakup semua kasus lama/yang sudah dikunjungi."
  },
  {
    "category": "Agent Management",
    "question": "Bisakah satu Agent memiliki beberapa Territory?",
    "answer": "Ikuti dukungan konfigurasi dan kebijakan penugasan; cek dampak pada pelanggan sebelum perubahan."
  },
  {
    "category": "Agent Management",
    "question": "Bagaimana memastikan Agent baru memperoleh pelanggan?",
    "answer": "Periksa Circle, Region, Territory, email Agent, dan hasil assignment setelah sinkronisasi."
  },
  {
    "category": "Agent Management",
    "question": "Mengapa Agent aktif tidak masuk Reports?",
    "answer": "Periksa filter tanggal, Agent/Organization, cakupan Circle, serta aktivitas yang tersedia."
  },
  {
    "category": "Upload & Data Management",
    "question": "Siapa yang memiliki akses untuk mengunggah data pelanggan?",
    "answer": "Fitur Upload Customers hanya dapat diakses oleh National Superadmin. National Superadmin bertanggung jawab untuk mengunggah data pelanggan ke CRL Field App serta memastikan data yang diunggah telah sesuai dengan format dan ketentuan yang berlaku. Circle Superadmin dan Agent tidak memiliki akses untuk mengunggah data pelanggan secara massal."
  },
  {
    "category": "Upload & Data Management",
    "question": "Apa yang dicek sebelum upload?",
    "answer": "Validasi format, kolom wajib, Customer ID, duplikasi, dan tipe data."
  },
  {
    "category": "Upload & Data Management",
    "question": "Mengapa upload gagal?",
    "answer": "Bisa karena format, kolom hilang, nilai tidak valid, konflik identitas, atau masalah koneksi."
  },
  {
    "category": "Upload & Data Management",
    "question": "Mengapa jumlah baris Excel berbeda dari hasil upload?",
    "answer": "Periksa baris kosong, duplikasi, penolakan validasi, dan pelanggan yang sudah ada."
  },
  {
    "category": "Upload & Data Management",
    "question": "Bagaimana memastikan customer berhasil di-upload?",
    "answer": "Cari Customer ID atau CRL ID pada Customers dan periksa detail serta penugasannya."
  },
  {
    "category": "Upload & Data Management",
    "question": "Mengapa customer di Supabase tidak terlihat dalam app?",
    "answer": "Periksa akses Circle, filter, case month, assignment, dan sinkronisasi."
  },
  {
    "category": "Upload & Data Management",
    "question": "Bagaimana menangani customer duplikat?",
    "answer": "Bandingkan Customer ID, CRL ID, case month dan riwayat. Jangan menghapus sebelum investigasi."
  },
  {
    "category": "Upload & Data Management",
    "question": "Apa itu Case Month?",
    "answer": "Periode penanganan kasus CRL menurut logika penagihan; tidak selalu sama dengan bulan kunjungan."
  },
  {
    "category": "Upload & Data Management",
    "question": "Mengapa pelanggan sama muncul di periode berbeda?",
    "answer": "Pelanggan dapat memiliki kasus pada case month yang berbeda. Bedakan berdasarkan identitas kasus dan periode."
  },
  {
    "category": "Assignment & Territory",
    "question": "Bagaimana assignment pelanggan berjalan?",
    "answer": "Assignment mengikuti Agent, Circle, Region, Territory, dan proses distribusi data."
  },
  {
    "category": "Assignment & Territory",
    "question": "Apakah semua customer Territory otomatis milik Agent baru?",
    "answer": "Tidak selalu. Ada riwayat penugasan dan aturan transfer pelanggan."
  },
  {
    "category": "Assignment & Territory",
    "question": "Apakah pelanggan yang sudah dikunjungi otomatis ditransfer?",
    "answer": "Pada alur transfer berjalan, pemindahan otomatis dibatasi untuk kasus belum dikunjungi pada case month aktif."
  },
  {
    "category": "Assignment & Territory",
    "question": "Mengapa customer masih pada Agent lama?",
    "answer": "Periksa case month, riwayat kunjungan, email Agent, Territory, dan waktu perubahan."
  },
  {
    "category": "Assignment & Territory",
    "question": "Bagaimana jika Agent resign masih memiliki pelanggan?",
    "answer": "Identifikasi kasus yang memerlukan follow-up lalu lakukan transfer sesuai prosedur."
  },
  {
    "category": "Assignment & Territory",
    "question": "Bisakah satu kasus aktif dimiliki dua Agent?",
    "answer": "Penugasan aktif harus mengikuti aturan sistem; riwayat beberapa Agent tidak berarti dua penugasan aktif."
  },
  {
    "category": "Reports & KPI",
    "question": "Apa fungsi Reports?",
    "answer": "Memantau portfolio, aktivitas lapangan, attendance, produktivitas, serta hasil recovery dengan periode dan filter yang dipilih."
  },
  {
    "category": "Reports & KPI",
    "question": "Bagaimana susunan dashboard Reports?",
    "answer": "Customer Portfolio, Field Activity, Attendance, Recovery Outcome, dan analisis pendukung."
  },
  {
    "category": "Reports & KPI",
    "question": "Apa itu Assigned in Range?",
    "answer": "Kasus CRL yang ditugaskan kepada Agent dalam rentang tanggal laporan."
  },
  {
    "category": "Reports & KPI",
    "question": "Apa itu Not Paid by End?",
    "answer": "Kasus dari cohort penugasan yang belum memiliki pembayaran terkonfirmasi sampai tanggal akhir laporan."
  },
  {
    "category": "Reports & KPI",
    "question": "Apa itu Paid?",
    "answer": "Pelanggan yang saat ini berstatus Paid pada populasi yang digunakan KPI terkait."
  },
  {
    "category": "Reports & KPI",
    "question": "Apa itu Paid by End?",
    "answer": "Kasus assigned pada periode terpilih yang sudah dibayar dan terkonfirmasi sebelum atau pada tanggal akhir laporan."
  },
  {
    "category": "Reports & KPI",
    "question": "Mengapa Paid dan Paid by End berbeda?",
    "answer": "Paid melihat status terkini, sedangkan Paid by End menerapkan cohort assignment dan cutoff pembayaran."
  },
  {
    "category": "Reports & KPI",
    "question": "Apa yang ditampilkan Recovery Outcome?",
    "answer": "Indikator hasil pemulihan, termasuk Paid by End dan Save by CRL per Circle."
  },
  {
    "category": "Reports & KPI",
    "question": "Apa itu Save by CRL?",
    "answer": "Pelanggan yang bayar setelah connected call terkonfirmasi, pertemuan pelanggan saat Visit, atau Promise-to-Pay yang tercatat."
  },
  {
    "category": "Reports & KPI",
    "question": "Apakah bayar setelah kunjungan tanpa bertemu dihitung Save by CRL?",
    "answer": "Tidak otomatis; perlu kontak CRL lain yang memenuhi syarat sebelum pembayaran."
  },
  {
    "category": "Reports & KPI",
    "question": "Apa itu Save Rate?",
    "answer": "Persentase pelanggan saved by CRL dibanding pelanggan unik dengan kontak CRL yang memenuhi syarat pada periode laporan."
  },
  {
    "category": "Reports & KPI",
    "question": "Bagaimana rumus Save Rate?",
    "answer": "Unique Saved by CRL dibagi Unique Customers with Qualifying Contact dikali 100 persen."
  },
  {
    "category": "Reports & KPI",
    "question": "Bagaimana penghitungan Save Rate per bulan?",
    "answer": "Kontak yang memenuhi syarat harus ada pada bulan akhir laporan dan pembayaran terjadi sesudahnya sampai cutoff yang dipilih."
  },
  {
    "category": "Reports & KPI",
    "question": "Apakah repeat visit membuat pelanggan dihitung berkali-kali?",
    "answer": "Tidak. Save Rate mengelompokkan pelanggan unik per Circle."
  },
  {
    "category": "Reports & KPI",
    "question": "Apa saja kartu Save Rate National?",
    "answer": "National dapat melihat JAVA, JAYA, SUMATRA, dan Overall."
  },
  {
    "category": "Reports & KPI",
    "question": "Apa kartu Save Rate untuk Circle Superadmin?",
    "answer": "Hanya kartu Circle yang ditugaskan kepada akun tersebut."
  },
  {
    "category": "Reports & KPI",
    "question": "Bagaimana Overall Save Rate dihitung?",
    "answer": "Total pelanggan unik terselamatkan dibanding total pelanggan unik dengan kontak memenuhi syarat secara National."
  },
  {
    "category": "Reports & KPI",
    "question": "Mengapa Overall bukan rata-rata tiga Circle?",
    "answer": "Jumlah dasar per Circle berbeda. Overall memakai gabungan pembilang dan penyebut, bukan rata-rata persentase."
  },
  {
    "category": "Reports & KPI",
    "question": "Apa beda Pre-Visits dan Total Visits?",
    "answer": "Pre-Visits mencatat aktivitas kontak awal; Total Visits menghitung kunjungan lapangan termasuk pengulangan."
  },
  {
    "category": "Reports & KPI",
    "question": "Apa itu Unique Visited Customers?",
    "answer": "Jumlah pelanggan unik yang dikunjungi. Repeat visit ke pelanggan sama tidak menambah unique customer."
  },
  {
    "category": "Reports & KPI",
    "question": "Apa itu Attendance Days?",
    "answer": "Jumlah hari kehadiran yang tercatat sesuai definisi agregasi dalam laporan."
  },
  {
    "category": "Reports & KPI",
    "question": "Apa itu Missing Checkout?",
    "answer": "Hari Check-In tanpa catatan Check-Out yang sesuai dan perlu verifikasi."
  },
  {
    "category": "Reports & KPI",
    "question": "Apa itu Target Attainment?",
    "answer": "Persentase pencapaian aktivitas dibanding target yang dikonfigurasi."
  },
  {
    "category": "Reports & KPI",
    "question": "Mengapa Target Attainment kosong?",
    "answer": "Target bisa belum diisi atau pembagi/data dasar perhitungan tidak tersedia."
  },
  {
    "category": "Reports & KPI",
    "question": "Apa arti Activity Gap?",
    "answer": "Jeda aktivitas berdasarkan log Check-In/Pre-Visit/Visit; bukan bukti otomatis Agent tidak bekerja."
  },
  {
    "category": "Monitoring, Attendance & GPS",
    "question": "Bagaimana memonitor aktivitas Agent?",
    "answer": "Gunakan Reports, Attendance, GPS/Location dan riwayat Pre-Visit/Visit sesuai Circle."
  },
  {
    "category": "Monitoring, Attendance & GPS",
    "question": "Bagaimana jika Agent tidak Check-In?",
    "answer": "Konfirmasi kondisi Agent dan periksa masalah jaringan/perangkat sebelum evaluasi."
  },
  {
    "category": "Monitoring, Attendance & GPS",
    "question": "Bagaimana jika Agent lupa Check-Out?",
    "answer": "Periksa catatan Attendance, konfirmasi Agent, lalu tindak lanjut menurut prosedur."
  },
  {
    "category": "Monitoring, Attendance & GPS",
    "question": "Apakah GPS dapat memverifikasi Visit?",
    "answer": "GPS bukti pendukung; cocokkan dengan waktu aktivitas, foto dan hasil form."
  },
  {
    "category": "Monitoring, Attendance & GPS",
    "question": "Mengapa GPS Agent tidak selalu muncul?",
    "answer": "Bisa karena izin, sinyal, jaringan, browser latar belakang, atau proses lokasi gagal."
  },
  {
    "category": "Monitoring, Attendance & GPS",
    "question": "Bolehkah Circle Superadmin melihat semua GPS?",
    "answer": "Hanya Agent dan data yang termasuk lingkup Circle serta hak aksesnya."
  },
  {
    "category": "Monitoring, Attendance & GPS",
    "question": "Mengapa Attendance ada tetapi Visit kosong?",
    "answer": "Attendance dan Visit dicatat terpisah. Cek aktivitas lain atau kendala pengisian."
  },
  {
    "category": "Re-engagement",
    "question": "Apa fungsi Re-engagement?",
    "answer": "Mengelola tindak lanjut pelanggan yang memenuhi kriteria recovery lanjutan."
  },
  {
    "category": "Re-engagement",
    "question": "Bagaimana pelanggan masuk Re-engagement?",
    "answer": "Dari kriteria status, periode, dan aturan data yang berlaku pada program."
  },
  {
    "category": "Re-engagement",
    "question": "Apakah Re-engagement memiliki Priority khusus?",
    "answer": "Ya, dapat memakai prioritas tersendiri untuk pengurutan aktivitas."
  },
  {
    "category": "Re-engagement",
    "question": "Bagaimana jika priority Re-engagement salah?",
    "answer": "Periksa data dan konfigurasi terbaru; lakukan koreksi melalui mekanisme yang berwenang."
  },
  {
    "category": "Re-engagement",
    "question": "Mengapa pelanggan hilang dari Re-engagement?",
    "answer": "Bisa berubah Paid/Terminated atau tidak lagi memenuhi kriteria."
  },
  {
    "category": "Re-engagement",
    "question": "Apakah Pre-Visit/Visit Re-engagement masuk laporan?",
    "answer": "Aktivitas tersimpan bisa dihitung sesuai populasi dan definisi KPI masing-masing laporan."
  },
  {
    "category": "Sync & Troubleshooting",
    "question": "Mengapa status pembayaran belum berubah?",
    "answer": "Pembaruan bergantung pada sumber pembayaran dan sinkronisasi. Pastikan bukti terkonfirmasi."
  },
  {
    "category": "Sync & Troubleshooting",
    "question": "Bagaimana jika angka Reports berbeda dari Supabase?",
    "answer": "Samakan cutoff, filter, sumber data, dan KPI yang dibandingkan."
  },
  {
    "category": "Sync & Troubleshooting",
    "question": "Mengapa sebagian Reports tidak bisa dimuat?",
    "answer": "Periksa pesan error; penyebab dapat berupa timeout query, koneksi, atau kesalahan server."
  },
  {
    "category": "Sync & Troubleshooting",
    "question": "Apa arti Statement Timeout?",
    "answer": "Query melewati batas waktu eksekusi yang diizinkan; tidak otomatis berarti data hilang."
  },
  {
    "category": "Sync & Troubleshooting",
    "question": "Apakah semua dashboard tidak valid jika satu section error?",
    "answer": "Belum tentu. Bagian lain mungkin berhasil, tetapi angka kosong akibat error bukan nol."
  },
  {
    "category": "Sync & Troubleshooting",
    "question": "Mengapa jumlah pelanggan berubah setelah refresh?",
    "answer": "Data dapat tersinkronisasi, dibayar, diassign ulang, atau terpengaruh filter."
  },
  {
    "category": "Sync & Troubleshooting",
    "question": "Mengapa angka laporan historis berubah?",
    "answer": "Sebagian KPI berbasis status terkini atau sinkronisasi retrospektif. Catat cutoff laporan resmi."
  },
  {
    "category": "Sync & Troubleshooting",
    "question": "Apa yang dicek sebelum eskalasi selisih angka?",
    "answer": "Bandingkan tanggal, Circle, Agent, Organization, case month, identitas, definisi KPI dan payment date."
  },
  {
    "category": "Sync & Troubleshooting",
    "question": "Bolehkah ubah data langsung di Supabase?",
    "answer": "Hanya pihak berwenang, setelah memahami efek pada audit dan sinkronisasi. Utamakan fitur aplikasi."
  },
  {
    "category": "Sync & Troubleshooting",
    "question": "Bagaimana jika data berubah setelah sinkronisasi?",
    "answer": "Periksa perubahan status, assignment dan kriteria tampilan sebelum melakukan koreksi."
  }
]
