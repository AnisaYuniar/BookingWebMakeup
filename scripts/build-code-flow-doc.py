"""Build the illustrated code-flow guide from the current source files."""

from __future__ import annotations

import re
from dataclasses import dataclass
from pathlib import Path

from docx import Document
from docx.enum.section import WD_ORIENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt
from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "docs" / "code-flow"
SNAPSHOTS = ASSETS / "screenshots"
DIAGRAMS = ASSETS / "diagrams"
OUTPUT = ROOT / "docs" / "ALUR_FITUR_UTAMA_BERGAMBAR.docx"
FONT_MONO_CANDIDATES = (
    Path("C:/Windows/Fonts/CascadiaCode.ttf"),
    Path("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"),
)
FONT_TEXT_CANDIDATES = (
    Path("C:/Windows/Fonts/arial.ttf"),
    Path("/usr/share/fonts/truetype/liberation2/LiberationSans-Regular.ttf"),
)


@dataclass(frozen=True)
class Shot:
    title: str
    path: str
    anchor: str
    before: int
    after: int
    explanation: str


@dataclass(frozen=True)
class Flow:
    slug: str
    title: str
    lead: str
    nodes: tuple[tuple[str, str], ...]
    shots: tuple[Shot, ...]
    result: str


FLOWS = (
    Flow(
        "01-katalog-keranjang",
        "Katalog dan keranjang",
        "Pengunjung memilih paket dari storefront. Pilihan masuk ke keranjang browser sebelum dipakai formulir booking.",
        (
            ("UI", "Halaman paket / lookbook"),
            ("Client", "addPackage()"),
            ("State", "CartProvider.addPackage()"),
            ("Logic", "addCartItem() dan summarizeCart()"),
            ("Store", "localStorage: nicha-cart"),
        ),
        (
            Shot("Paket memanggil keranjang", "src/components/pages/PackagesCatalogClient.tsx", "addPackage(pkg.id, true);", 3, 1, "Klik pada paket memanggil addPackage() dan membuka drawer keranjang."),
            Shot("Lookbook mengarah ke booking", "src/components/pages/LookbookCatalogClient.tsx", "addPackage(activePackage.id, false);", 2, 3, "Lookbook menambahkan paket terkait, lalu mengarahkan pengunjung ke formulir jadwal."),
            Shot("Store menyimpan pilihan", "src/lib/cart/cart-store.tsx", "const addPackage = useCallback((packageId: string, openOnAdd = true) => {", 2, 13, "CartProvider memakai addCartItem(), menulis localStorage, dan memberi tahu komponen yang berlangganan."),
        ),
        "Storefront publik membaca paket dan lookbook dari src/data/. Panel admin menulis tabel database; perubahan admin belum langsung mengganti katalog publik.",
    ),
    Flow(
        "02-autentikasi-rbac",
        "Autentikasi dan RBAC",
        "Akses dashboard dan admin dicek di awal permintaan, pada halaman server, dan lagi sebelum Server Action admin menulis data.",
        (
            ("Request", "/login, /dashboard, /admin"),
            ("Proxy", "proxy() + getProxyRedirect()"),
            ("Auth", "signInAction() / getAuthContext()"),
            ("Guard", "requireUser() / requireAdmin()"),
            ("Action", "assertAdmin() sebelum mutasi"),
        ),
        (
            Shot("Proxy memeriksa role", "src/proxy.ts", "const needsRoleCheck =", 4, 20, "Proxy mengambil role dari metadata atau tabel User, lalu meminta tujuan redirect dari aturan RBAC."),
            Shot("Login membuat sesi", "src/app/actions/auth.ts", "const { data, error } = await supabase.auth.signInWithPassword(credentials.data);", 4, 20, "Server Action memvalidasi kredensial, membaca role, dan memilih tujuan setelah login."),
            Shot("Halaman admin memerlukan role", "src/lib/auth/session.ts", "export async function requireAdmin(nextPath = \"/admin\"):", 0, 19, "requireAdmin() menolak tamu atau klien biasa; assertAdmin() dipakai ulang di action admin."),
        ),
        "Role yang tersedia adalah CLIENT dan ADMIN. Pemeriksaan pada UI saja tidak memberi hak menulis.",
    ),
    Flow(
        "03-booking-slot",
        "Booking, slot, dan penerbitan tiket",
        "Formulir membaca keranjang, mengambil slot tersedia, lalu server menghitung ulang dan menyimpan reservasi.",
        (
            ("Route", "BookPage() pilih tamu / akun"),
            ("Client", "BookShellClient() + useCart()"),
            ("API", "GET /api/slots"),
            ("Engine", "getAvailableSlotsForDate()"),
            ("API", "POST /api/bookings"),
            ("DB", "Order + OrderItem + SlotHold"),
        ),
        (
            Shot("Rute memilih layout", "src/app/book/page.tsx", "if (context?.role === \"CLIENT\") {", 0, 4, "BookPage() memakai getAuthContext() untuk memilih tampilan akun atau tamu."),
            Shot("Client meminta slot", "src/components/pages/BookShellClient.tsx", "void fetch(", 5, 20, "Perubahan tanggal, durasi, atau jumlah orang memicu permintaan slot baru."),
            Shot("API meneruskan query", "src/app/api/slots/route.ts", "const result = await getAvailableSlotsForDate(", 7, 13, "GET /api/slots memvalidasi query dan menyerahkan hitungan ke slot engine."),
            Shot("Engine membaca jadwal dan hold", "src/lib/booking/slot-engine.ts", "const [{ data: schedule }, { data: blocked }, { data: holds }] =", 4, 24, "Engine membaca jam kerja, blokir, dan hold aktif sebelum menghitung jam yang tidak bertabrakan."),
            Shot("Formulir membuat order", "src/components/pages/BookShellClient.tsx", "let res: Response;", 1, 26, "handleCreateSchedule() mengirim JSON atau multipart bila ada foto, lalu memakai checkout.href dari respons."),
            Shot("Server memeriksa ulang katalog", "src/app/api/bookings/route.ts", "const cartCheck = validateCartRules(data.items, catalog);", 4, 20, "Server memvalidasi aturan cart dan menghitung harga serta jumlah orang dari katalog yang tersedia."),
            Shot("Server menahan slot", "src/app/api/bookings/route.ts", "const { error: holdErr } = await supabase.from(\"SlotHold\").insert({", 5, 20, "OrderItem dan SlotHold disimpan setelah Order; constraint database mencegah jadwal bertumpuk."),
        ),
        "Order baru berstatus PENDING_PAYMENT dengan SlotHold HELD selama dua jam. Akun menuju dashboard payment; tamu menerima tautan rahasia.",
    ),
    Flow(
        "04-pembayaran-verifikasi",
        "Pembayaran dan verifikasi admin",
        "Pemesan mengunggah bukti, lalu admin menyetujui atau menolaknya. Keputusan mengubah status order dan hold.",
        (
            ("Client", "PaymentCheckout.submit()"),
            ("API", "POST /api/bookings/proof"),
            ("DB", "PaymentProof + Order"),
            ("Admin UI", "AdminOrdersClient.handleVerify()"),
            ("Action", "verifyPaymentAction()"),
            ("DB", "Order + SlotHold + riwayat"),
        ),
        (
            Shot("Form pembayaran mengirim bukti", "src/components/booking/PaymentCheckout.tsx", "const data = new FormData();", 4, 19, "Client mengirim kode, metode, skema, file bukti, dan token bila pembeli adalah tamu."),
            Shot("API memeriksa pemilik dan hold", "src/app/api/bookings/proof/route.ts", "const isAuthorized =", 5, 25, "Server memastikan akses sah dan tiket masih berada dalam masa tahan slot."),
            Shot("API menyimpan bukti dan status", "src/app/api/bookings/proof/route.ts", "const { data: updatedOrder, error: updateError } = await supabase.from(\"Order\")", 4, 22, "Setelah PaymentProof tersimpan, order berpindah ke WAITING_VERIFICATION dan riwayat ditambah."),
            Shot("Panel admin memanggil verifikasi", "src/components/admin/AdminOrdersClient.tsx", "const res = await verifyPaymentAction({", 5, 12, "AdminOrdersClient mengirim pilihan setuju atau tolak serta bukti yang sedang diperiksa."),
            Shot("Admin memutuskan pembayaran", "src/app/actions/admin.ts", "const nextStatus = decision === \"APPROVE\" ? \"VERIFIED_PAID\" : \"PAYMENT_REJECTED\";", 4, 24, "verifyPaymentAction() memilih status lanjutan. Penolakan memperpanjang tenggat; persetujuan mengonfirmasi hold."),
            Shot("Persetujuan mengunci slot", "src/app/actions/admin.ts", "if (decision === \"APPROVE\") {", 4, 16, "Setelah order diperbarui, persetujuan mengubah SlotHold menjadi CONFIRMED dan mencatat perubahan status."),
        ),
        "Alur utama: PENDING_PAYMENT → WAITING_VERIFICATION → VERIFIED_PAID. Jika ditolak, PAYMENT_REJECTED dapat mengunggah ulang bukti.",
    ),
    Flow(
        "05-pelacakan-dashboard",
        "Pelacakan tiket dan dashboard klien",
        "Kode tiket membuka status ringkas. Detail memerlukan token tamu atau sesi akun pemilik; dashboard mengumpulkan order milik akun.",
        (
            ("Client", "GuestTicketClient()"),
            ("API", "GET status / POST detail"),
            ("Auth", "token hash atau userId"),
            ("Reader", "buildBookingTicket()"),
            ("Panel", "DashboardPage()"),
            ("DB", "Order + item + bukti + riwayat"),
        ),
        (
            Shot("Client memakai token rahasia", "src/components/booking/GuestTicketClient.tsx", "const urlToken = url.searchParams.get(\"token\");", 3, 16, "Token dari URL disimpan ke sessionStorage dan dipakai untuk meminta detail tiket."),
            Shot("API membatasi detail", "src/app/api/bookings/track/route.ts", "const tokenMatches =", 5, 15, "POST memeriksa hash token atau kepemilikan akun sebelum memanggil pembaca tiket."),
            Shot("Pembaca menyusun tiket", "src/lib/booking/ticket-reader.ts", "export async function buildBookingTicket(", 0, 23, "buildBookingTicket() menyatukan OrderItem, riwayat status, paket, dan metode pembayaran."),
            Shot("Dashboard mengklaim order tamu", "src/app/dashboard/page.tsx", "if (ctx.user.email_confirmed_at && ctx.user.email) {", 2, 21, "Order tamu dengan email sama diklaim hanya bila email akun telah terverifikasi."),
        ),
        "GET /api/bookings/track mengembalikan kode dan status saja. POST mengembalikan detail setelah autentikasi berhasil.",
    ),
    Flow(
        "06-manajemen-admin",
        "Manajemen jadwal, paket, dan lookbook",
        "Halaman admin membaca tabel, komponen client memanggil Server Action, dan action memvalidasi role sebelum menyimpan perubahan.",
        (
            ("Route", "admin/schedule, packages, lookbook"),
            ("Client", "Admin*Client"),
            ("Guard", "assertAdmin()"),
            ("Action", "update / upsert / toggle"),
            ("DB", "WorkingSchedule / ServicePackage / LookbookItem"),
        ),
        (
            Shot("Jadwal memanggil Server Action", "src/components/admin/AdminScheduleClient.tsx", "const res = await updateWorkingScheduleAction(row);", 5, 17, "Client jadwal memanggil action untuk jam kerja dan blokir."),
            Shot("Action menyimpan jam kerja", "src/app/actions/admin.ts", "const { error } = await supabase.from(\"WorkingSchedule\").upsert({", 5, 19, "Jam kerja yang disimpan akan dibaca kembali oleh slot engine."),
            Shot("Action menyimpan paket", "src/app/actions/admin.ts", "const { error } = await supabase.from(\"ServicePackage\").upsert({", 5, 22, "Perubahan paket disimpan ke ServicePackage untuk pembacaan server dan panel admin."),
            Shot("Action menyimpan lookbook", "src/app/actions/admin.ts", "const { error } = await supabase.from(\"LookbookItem\").upsert({", 5, 20, "Perubahan lookbook disimpan ke LookbookItem; halaman publik saat ini masih memakai data statis."),
        ),
        "Action memanggil revalidatePath() sesudah perubahan. UI katalog publik tetap memakai src/data/ sampai sumber datanya disatukan.",
    ),
)


NODE_PATHS = {
    "Halaman paket / lookbook": "src/app/packages/page.tsx; src/app/lookbook/page.tsx",
    "addPackage()": "src/components/pages/PackagesCatalogClient.tsx",
    "CartProvider.addPackage()": "src/lib/cart/cart-store.tsx",
    "addCartItem() dan summarizeCart()": "src/lib/cart/cart-logic.ts",
    "localStorage: nicha-cart": "src/lib/cart/cart-store.tsx",
    "/login, /dashboard, /admin": "src/proxy.ts",
    "proxy() + getProxyRedirect()": "src/proxy.ts; src/lib/auth/roles.ts",
    "signInAction() / getAuthContext()": "src/app/actions/auth.ts; src/lib/auth/session.ts",
    "requireUser() / requireAdmin()": "src/lib/auth/session.ts",
    "assertAdmin() sebelum mutasi": "src/app/actions/admin.ts",
    "BookPage() pilih tamu / akun": "src/app/book/page.tsx",
    "BookShellClient() + useCart()": "src/components/pages/BookShellClient.tsx",
    "GET /api/slots": "src/app/api/slots/route.ts",
    "getAvailableSlotsForDate()": "src/lib/booking/slot-engine.ts",
    "POST /api/bookings": "src/app/api/bookings/route.ts",
    "Order + OrderItem + SlotHold": "prisma/schema.prisma",
    "PaymentCheckout.submit()": "src/components/booking/PaymentCheckout.tsx",
    "POST /api/bookings/proof": "src/app/api/bookings/proof/route.ts",
    "PaymentProof + Order": "prisma/schema.prisma",
    "AdminOrdersClient.handleVerify()": "src/components/admin/AdminOrdersClient.tsx",
    "verifyPaymentAction()": "src/app/actions/admin.ts",
    "Order + SlotHold + riwayat": "prisma/schema.prisma",
    "GuestTicketClient()": "src/components/booking/GuestTicketClient.tsx",
    "GET status / POST detail": "src/app/api/bookings/track/route.ts",
    "token hash atau userId": "src/app/api/bookings/track/route.ts",
    "buildBookingTicket()": "src/lib/booking/ticket-reader.ts",
    "DashboardPage()": "src/app/dashboard/page.tsx",
    "Order + item + bukti + riwayat": "prisma/schema.prisma",
    "admin/schedule, packages, lookbook": "src/app/admin/*/page.tsx",
    "Admin*Client": "src/components/admin/",
    "assertAdmin()": "src/lib/auth/session.ts",
    "update / upsert / toggle": "src/app/actions/admin.ts",
    "WorkingSchedule / ServicePackage / LookbookItem": "prisma/schema.prisma",
}


TOKEN_RE = re.compile(
    r'//.*|"(?:\\.|[^"\\])*"|\x27(?:\\.|[^\x27\\])*\x27|'
    r'\b(?:async|await|const|export|function|if|else|return|let|new|throw|'
    r'type|interface|true|false|null|undefined|try|catch|finally|from|import)\b|'
    r'\b\d+(?:_\d+)*\b'
)


def font(candidates: tuple[Path, ...], size: int) -> ImageFont.FreeTypeFont:
    path = next((candidate for candidate in candidates if candidate.exists()), None)
    if path is None:
        raise FileNotFoundError(f"No suitable font among: {candidates}")
    return ImageFont.truetype(str(path), size)


def snippet(shot: Shot) -> tuple[int, list[str]]:
    lines = (ROOT / shot.path).read_text(encoding="utf-8").splitlines()
    hits = [i for i, line in enumerate(lines) if shot.anchor in line]
    if len(hits) != 1:
        raise ValueError(f"Expected one anchor in {shot.path}: {shot.anchor!r}; got {len(hits)}")
    start = max(0, hits[0] - shot.before)
    end = min(len(lines), hits[0] + shot.after + 1)
    return start + 1, lines[start:end]


def draw_syntax_line(
    draw: ImageDraw.ImageDraw,
    x: int,
    y: int,
    line: str,
    code_font: ImageFont.FreeTypeFont,
) -> None:
    position = 0
    for match in TOKEN_RE.finditer(line):
        plain = line[position : match.start()]
        draw.text((x, y), plain, font=code_font, fill="#273343")
        x += int(draw.textlength(plain, font=code_font))
        token = match.group()
        color = "#6b7280" if token.startswith("//") else "#a54836" if token.startswith(("'", '"')) else "#0b688b" if token[0].isdigit() else "#7545a0"
        draw.text((x, y), token, font=code_font, fill=color)
        x += int(draw.textlength(token, font=code_font))
        position = match.end()
    draw.text((x, y), line[position:], font=code_font, fill="#273343")


def render_shot(shot: Shot, output: Path) -> tuple[int, int]:
    start, lines = snippet(shot)
    code_font = font(FONT_MONO_CANDIDATES, 24)
    label_font = font(FONT_TEXT_CANDIDATES, 26)
    number_font = font(FONT_MONO_CANDIDATES, 21)
    widest = max(int(code_font.getlength(line.expandtabs(2))) for line in lines)
    width = max(1700, widest + 190)
    line_height = 37
    height = 136 + line_height * len(lines) + 34
    image = Image.new("RGB", (width, height), "#f7f9fb")
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((2, 2, width - 3, height - 3), radius=24, outline="#cbd5e1", width=3)
    draw.rounded_rectangle((3, 3, width - 4, 99), radius=22, fill="#172437")
    draw.rectangle((3, 77, width - 4, 99), fill="#172437")
    draw.text((40, 29), shot.path, font=label_font, fill="#ffffff")
    draw.text((width - 265, 30), f"baris {start}-{start + len(lines) - 1}", font=number_font, fill="#b8d7e8")
    draw.line((127, 119, 127, height - 27), fill="#d5dde6", width=2)
    for offset, raw in enumerate(lines):
        y = 122 + offset * line_height
        number = str(start + offset)
        draw.text((109 - int(number_font.getlength(number)), y), number, font=number_font, fill="#8793a3")
        draw_syntax_line(draw, 151, y, raw.expandtabs(2), code_font)
    output.parent.mkdir(parents=True, exist_ok=True)
    image.save(output, optimize=True)
    return start, start + len(lines) - 1


def render_flow(flow: Flow, png: Path, mmd: Path) -> None:
    width = 2100
    node_height = 132
    gap = 65
    top = 100
    height = top + len(flow.nodes) * (node_height + gap) + 30
    image = Image.new("RGB", (width, height), "#ffffff")
    draw = ImageDraw.Draw(image)
    title_font = font(FONT_TEXT_CANDIDATES, 38)
    role_font = font(FONT_TEXT_CANDIDATES, 23)
    name_font = font(FONT_TEXT_CANDIDATES, 31)
    draw.text((110, 31), flow.title, font=title_font, fill="#172437")
    lines = [f"flowchart TD", f"  %% {flow.title}"]
    for index, (role, label) in enumerate(flow.nodes):
        y = top + index * (node_height + gap)
        fill = "#e9f3f8" if role in ("Client", "UI", "Panel", "Admin UI") else "#f1eef8" if role in ("API", "Action", "Auth", "Proxy", "Guard", "Route", "Reader", "Engine", "Logic") else "#edf5ed"
        draw.rounded_rectangle((110, y, width - 110, y + node_height), radius=22, fill=fill, outline="#9bb3c3", width=3)
        draw.text((150, y + 16), role.upper(), font=role_font, fill="#40647a")
        draw.text((150, y + 46), label, font=name_font, fill="#172437")
        source = NODE_PATHS[label]
        draw.text((150, y + 93), source, font=role_font, fill="#506678")
        safe = label.replace('"', "'")
        lines.append(f'  N{index}["{role}: {safe}<br/>{source}"]')
        if index:
            lines.append(f"  N{index - 1} --> N{index}")
            x = width // 2
            arrow_y = y - gap // 2
            draw.line((x, y - gap, x, y - 13), fill="#4b7288", width=6)
            draw.polygon(((x - 13, y - 24), (x + 13, y - 24), (x, y - 8)), fill="#4b7288")
    png.parent.mkdir(parents=True, exist_ok=True)
    image.save(png, optimize=True)
    mmd.write_text("\n".join(lines) + "\n", encoding="utf-8")


def setup_document() -> Document:
    document = Document()
    section = document.sections[0]
    section.orientation = WD_ORIENT.LANDSCAPE
    section.page_width = Cm(29.7)
    section.page_height = Cm(21)
    section.top_margin = Cm(1.7)
    section.bottom_margin = Cm(1.6)
    section.left_margin = Cm(2)
    section.right_margin = Cm(2)
    styles = document.styles
    for name in ("Normal", "Title", "Heading 1", "Heading 2", "Caption"):
        style = styles[name]
        style.font.name = "Times New Roman"
        style.font.color.rgb = None
    styles["Normal"].font.size = Pt(11)
    styles["Normal"].paragraph_format.space_after = Pt(6)
    styles["Title"].font.size = Pt(22)
    styles["Heading 1"].font.size = Pt(16)
    styles["Heading 2"].font.size = Pt(12)
    styles["Caption"].font.size = Pt(9)
    styles["Caption"].font.italic = True
    for border in styles["Title"].element.xpath("./w:pPr/w:pBdr/w:bottom"):
        border.set(qn("w:val"), "nil")
    header = section.header.paragraphs[0]
    header.text = "Peta pembacaan kode  |  BookingWebMakeup"
    header.style = styles["Caption"]
    footer = section.footer.paragraphs[0]
    footer.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    footer.add_run("Halaman ")
    field = OxmlElement("w:fldSimple")
    field.set(qn("w:instr"), "PAGE")
    footer._p.append(field)
    return document


def add_picture(document: Document, path: Path, max_width_cm: float, max_height_cm: float) -> None:
    with Image.open(path) as image:
        ratio = image.width / image.height
    width = min(max_width_cm, max_height_cm * ratio)
    paragraph = document.add_paragraph()
    paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    paragraph.paragraph_format.space_after = Pt(2)
    paragraph.paragraph_format.keep_with_next = True
    paragraph.add_run().add_picture(str(path), width=Cm(width))


def build() -> None:
    SNAPSHOTS.mkdir(parents=True, exist_ok=True)
    DIAGRAMS.mkdir(parents=True, exist_ok=True)
    document = setup_document()
    document.add_heading("Alur Fitur Utama: Peta File dan Fungsi", 0)
    document.add_paragraph(
        "Panduan ini mengikuti jalur eksekusi dari halaman dan interaksi pengguna ke fungsi bisnis, "
        "API atau Server Action, lalu penyimpanan data. Gambar kode diambil langsung dari checkout ini; "
        "nomor baris menunjukkan posisi sumber saat dokumen dibuat."
    )
    document.add_paragraph(
        "Cara membaca: mulai dari diagram tiap fitur, lalu ikuti cuplikan kode menurut urutan nomor. "
        "Nama file dan rentang baris pada gambar memudahkan pencarian ulang di editor."
    )
    for flow_number, flow in enumerate(FLOWS, 1):
        document.add_page_break()
        document.add_heading(f"{flow_number}. {flow.title}", 1)
        document.add_paragraph(flow.lead)
        diagram_png = DIAGRAMS / f"{flow.slug}.png"
        render_flow(flow, diagram_png, DIAGRAMS / f"{flow.slug}.mmd")
        add_picture(document, diagram_png, 24.8, 11.8)
        caption = document.add_paragraph(
            f"Diagram {flow_number}. Urutan file dan fungsi untuk {flow.title.lower()}.",
            style="Caption",
        )
        caption.alignment = WD_ALIGN_PARAGRAPH.CENTER
        caption.paragraph_format.keep_with_next = True
        document.add_paragraph(flow.result)
        for shot_number, shot in enumerate(flow.shots, 1):
            document.add_heading(f"{flow_number}.{shot_number} {shot.title}", 2)
            image_path = SNAPSHOTS / f"{flow.slug}-{shot_number:02d}.png"
            first, last = render_shot(shot, image_path)
            add_picture(document, image_path, 24.8, 11.2)
            caption = document.add_paragraph(
                f"Gambar {flow_number}.{shot_number}. {shot.path}, baris {first}–{last}.",
                style="Caption",
            )
            caption.alignment = WD_ALIGN_PARAGRAPH.CENTER
            caption.paragraph_format.keep_with_next = True
            document.add_paragraph(shot.explanation)
    document.core_properties.title = "Alur Fitur Utama dan Peta Pembacaan Kode"
    document.core_properties.subject = "BookingWebMakeup: alur file, fungsi, API, dan database"
    document.save(OUTPUT)
    print(f"Word: {OUTPUT}")
    print(f"Diagrams: {len(FLOWS)}; code screenshots: {sum(len(f.shots) for f in FLOWS)}")


if __name__ == "__main__":
    build()
