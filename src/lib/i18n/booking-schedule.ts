export const bookingScheduleId = {
  date: "Tanggal acara", time: "Jam mulai", calendar: "Kalender tanggal acara",
  previousMonth: "Bulan sebelumnya", nextMonth: "Bulan berikutnya",
  available: "Tersedia", selected: "Terpilih", unavailable: "Tidak tersedia",
  chooseTime: "Pilih jam mulai yang sesuai. Semua waktu dalam WIB.",
  loading: "Memeriksa ketersediaan jam…", error: "Ketersediaan jam belum dapat dimuat.", retry: "Coba lagi",
  selectionCleared: "Jam sebelumnya tidak tersedia lagi. Silakan pilih jam lain.",
  empty: "Tidak ada jam tersedia untuk pilihan ini. Coba tanggal atau layanan lain.",
  quota: "Sisa kuota harian", people: "orang", range: "Rentang pemesanan",
  reasons: {
    BOOKED: "Sudah dipesan", BLOCKED: "Diblok studio", INSUFFICIENT_TIME: "Durasi tidak cukup",
    DAILY_QUOTA: "Kuota tidak cukup", CLOSED: "Studio tutup", OUT_OF_RANGE: "Di luar rentang",
    PAST: "Sudah lewat",
  },
};
export type BookingScheduleDictionary = typeof bookingScheduleId;
export const bookingScheduleEn: BookingScheduleDictionary = {
  date: "Event date", time: "Start time", calendar: "Event date calendar",
  previousMonth: "Previous month", nextMonth: "Next month",
  available: "Available", selected: "Selected", unavailable: "Unavailable",
  chooseTime: "Choose your preferred start time. All times are in WIB (UTC+7).",
  loading: "Checking available times…", error: "Time availability could not be loaded.", retry: "Try again",
  selectionCleared: "Your previous time is no longer available. Please choose another time.",
  empty: "No times are available for this selection. Try another date or service.",
  quota: "Daily quota left", people: "people", range: "Booking window",
  reasons: {
    BOOKED: "Already booked", BLOCKED: "Studio block", INSUFFICIENT_TIME: "Not enough time",
    DAILY_QUOTA: "Insufficient quota", CLOSED: "Studio closed", OUT_OF_RANGE: "Outside window",
    PAST: "Already passed",
  },
};
