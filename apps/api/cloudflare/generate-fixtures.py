from pathlib import Path
from zipfile import ZipFile
root = Path(__file__).parent
with ZipFile(root / "fixture.docx", "w") as z:
    z.writestr("[Content_Types].xml", '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>')
    z.writestr("_rels/.rels", '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>')
    z.writestr("word/document.xml", '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Fictional manuscript</w:t></w:r></w:p></w:body></w:document>')
stream = b"BT /F1 12 Tf 50 700 Td (Fictional manuscript) Tj ET"
objects = [b"<< /Type /Catalog /Pages 2 0 R >>", b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>", b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>", b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>", b"<< /Length %d >>\nstream\n"%len(stream)+stream+b"\nendstream"]
pdf = b"%PDF-1.4\n"
offsets = [0]
for i, obj in enumerate(objects, 1):
    offsets.append(len(pdf))
    pdf += b"%d 0 obj\n"%i + obj + b"\nendobj\n"
xref = len(pdf)
pdf += b"xref\n0 6\n0000000000 65535 f \n"
for offset in offsets[1:]:
    pdf += b"%010d 00000 n \n"%offset
pdf += b"trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n%d\n%%%%EOF\n"%xref
(root / "fixture.pdf").write_bytes(pdf)

from zipfile import ZIP_DEFLATED
def archive(name, extras, required=True, compression=0):
    with ZipFile(root / (name + ".docx"), "w", compression=compression) as z:
        if required:
            z.writestr("[Content_Types].xml", "<Types/>")
            z.writestr("word/document.xml", "<document/>")
        for path, data in extras:
            z.writestr(path, data)
archive("missing-components", [("other.xml", "test")], False)
archive("duplicate-path", [("WORD/DOCUMENT.XML", "test")])
archive("unsafe-path", [("../outside.xml", "test")])
archive("too-many-entries", [(f"extra/{i}.xml", "x") for i in range(999)])
archive("compression-limit", [("extra.xml", "x" * 100000)], compression=ZIP_DEFLATED)
archive("entry-size-limit", [("extra.xml", "x" * (10 * 1024 * 1024 + 1))])
