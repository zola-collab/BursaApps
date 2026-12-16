# BursaTrack

**BursaTrack** ialah aplikasi web untuk membantu pelabur saham Bursa Malaysia memantau nilai portfolio, mengawal risiko (*cut-loss* dan *circuit breaker*), merancang pembelian berkala (**DCA**), serta membuat simulasi pertumbuhan pelaburan dari tahun **2027 hingga 2029**.

---

## Pautan Aplikasi

Anda boleh terus mencuba aplikasi ini melalui pelayar web (telefon pintar atau komputer) di pautan berikut:

**[Buka Aplikasi BursaTrack](https://ais-pre-khkdt642d76zkwkczypdnb-791953628646.asia-southeast1.run.app)**

---

## Ciri-Ciri Utama

1. **Portfolio & Pantauan Cut-Loss**
   - Memaparkan nilai semasa portfolio, jumlah modal, serta peratusan untung atau rugi secara langsung.
   - Dilengkapi status **Circuit Breaker** untuk memantau had susut keseluruhan portfolio.
   - Carta pai **Peruntukan Aset** mengikut kategori (*Teras DC & Utiliti*, *Semikonduktor*, *Penampan Dividen & Tunai*, dan *Satelit Digital*).
   - Kad pantauan bagi setiap kaunter dengan status jelas seperti `PEGANG`, `AMARAN CUT-LOSS`, dan `KUNCI UNTUNG 50%`, serta kemudahan untuk mengemas kini harga semasa.

2. **Rekod Belian / Jualan**
   - Borang pantas untuk merekod transaksi **Beli** atau **Jual** saham Bursa Malaysia.
   - Mengira jumlah nilai transaksi secara automatik dan memaparkan paras harga pencetus **Had Cut-Loss** sebelum disimpan.
   - Setiap transaksi akan terus mengemas kini pegangan saham dan sejarah transaksi.

3. **Jadual DCA Q1 2027**
   - Perancang pembelian secara berkala (Dollar-Cost Averaging) untuk tempoh 3 bulan: **Januari, Februari, dan Mac 2027**.
   - Mempunyai senarai semak interaktif bagi setiap kaunter sasaran serta paparan kemajuan modal yang telah dilabur dan **Rizab Tunai Kecemasan**.

4. **Simulasi 2027–2029**
   - Graf interaktif bagi membandingkan 3 senario pulangan tahunan: **Konservatif (20%)**, **Sederhana (35%)**, dan **Agresif (100%)**.
   - Anda boleh melaraskan **Modal Permulaan**, **Suntikan Bulanan**, dan **Tempoh (1–3 Tahun)** menggunakan slider untuk melihat unjuran nilai portfolio masa hadapan.

5. **Tetapan & Eksport Data**
   - Tetapkan had *Circuit Breaker*, had *Cut-Loss* lalai, sasaran *Kunci Untung*, serta keutamaan notifikasi.
   - Eksport semua rekod transaksi ke fail **CSV** atau set semula data demo pada bila-bila masa.

---

## Cara Guna Secara Ringkas

1. Buka [pautan aplikasi BursaTrack](https://ais-pre-khkdt642d76zkwkczypdnb-791953628646.asia-southeast1.run.app).
2. Di tab **Portfolio**, semak kedudukan semasa setiap kaunter atau tekan **+ Rekod Transaksi** untuk menambah rekod belian atau jualan baharu.
3. Pergi ke tab **Jadual DCA** untuk menanda kaunter yang sudah dibeli bagi bulan Jan, Feb, atau Mac 2027.
4. Gunakan tab **Simulasi** untuk menguji pelbagai jumlah modal dan suntikan bulanan.
5. Buka tab **Tetapan** jika mahu mengubah had risiko atau memuat turun rekod transaksi dalam format CSV.

> **Nota Simpanan Data:** Semua rekod transaksi, pegangan saham, jadual DCA, dan tetapan disimpan terus dalam pelayar anda (*localStorage*), jadi data anda kekal walaupun halaman dimuat semula.

---

## Menjalankan Projek di Komputer Sendiri (Pembangun)

Jika anda ingin menjalankan kod ini secara tempatan:

```bash
# 1. Pasang pakej yang diperlukan
npm install

# 2. Mulakan pelayan pembangunan
npm run dev
```

Kemudian buka `http://localhost:3000` di pelayar web anda.
