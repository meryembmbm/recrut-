import os
from datetime import datetime
from typing import List


class ReportGenerator:
    def __init__(self):
        self.output_dir = "uploads/reports"
        os.makedirs(self.output_dir, exist_ok=True)

    def generate_pdf(self, job, candidates: List) -> str:
        """Génère un rapport PDF et retourne son chemin."""
        try:
            from reportlab.lib.pagesizes import A4
            from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
            from reportlab.lib.units import cm
            from reportlab.lib import colors
            from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
            from reportlab.lib.enums import TA_CENTER, TA_LEFT

            filename = f"rapport_{job.id}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.pdf"
            filepath = os.path.join(self.output_dir, filename)

            doc = SimpleDocTemplate(
                filepath, pagesize=A4,
                rightMargin=2*cm, leftMargin=2*cm,
                topMargin=2*cm, bottomMargin=2*cm
            )

            styles = getSampleStyleSheet()
            story  = []

            # ── Styles ────────────────────────────────────────────────────
            title_style = ParagraphStyle("title", parent=styles["Title"],
                                         fontSize=20, textColor=colors.HexColor("#1a1a2e"),
                                         spaceAfter=6)
            sub_style   = ParagraphStyle("sub", parent=styles["Normal"],
                                         fontSize=11, textColor=colors.HexColor("#555555"))
            body_style  = ParagraphStyle("body", parent=styles["Normal"],
                                         fontSize=10, leading=14)
            bold_style  = ParagraphStyle("bold", parent=styles["Normal"],
                                         fontSize=10, fontName="Helvetica-Bold")
            small_style = ParagraphStyle("small", parent=styles["Normal"],
                                         fontSize=9, textColor=colors.HexColor("#777777"))

            # Style pour le texte dans les cellules du tableau (avec word wrap)
            cell_style  = ParagraphStyle("cell", parent=styles["Normal"],
                                         fontSize=9, leading=12, wordWrap='CJK')
            cell_bold   = ParagraphStyle("cell_bold", parent=styles["Normal"],
                                         fontSize=9, leading=12, fontName="Helvetica-Bold",
                                         textColor=colors.white)

            # ── En-tête ──────────────────────────────────────────────────
            story.append(Paragraph("Rapport de Recrutement", title_style))
            story.append(Paragraph(f"Poste : <b>{job.title}</b>", sub_style))
            story.append(Paragraph(
                f"Généré le {datetime.now().strftime('%d/%m/%Y à %H:%M')} "
                f"— {len(candidates)} candidat(s) sélectionné(s)",
                small_style
            ))
            story.append(HRFlowable(width="100%", thickness=1,
                                    color=colors.HexColor("#cccccc"), spaceAfter=12))

            # ── Tableau de classement ─────────────────────────────────────
            story.append(Paragraph("Classement des candidats", styles["Heading2"]))
            story.append(Spacer(1, 6))

            # Largeur utilisable = A4 (21cm) - marges (4cm) = 17cm
            # Colonnes : # | Nom | Email | Score | Compétences
            col_widths = [0.8*cm, 3.8*cm, 5*cm, 2*cm, 5.4*cm]

            # En-tête avec Paragraphs pour le word wrap
            header_row = [
                Paragraph("<b>#</b>",              cell_bold),
                Paragraph("<b>Nom</b>",             cell_bold),
                Paragraph("<b>Email</b>",            cell_bold),
                Paragraph("<b>Score</b>",            cell_bold),
                Paragraph("<b>Compétences clés</b>", cell_bold),
            ]

            table_data = [header_row]
            for i, c in enumerate(candidates, 1):
                score_pct  = f"{round((c.global_score or 0) * 100)}%"
                skills_str = ", ".join((c.skills or [])[:4]) or "—"
                table_data.append([
                    Paragraph(str(i),      cell_style),
                    Paragraph(c.name,      cell_style),
                    Paragraph(c.email,     cell_style),
                    Paragraph(score_pct,   cell_style),
                    Paragraph(skills_str,  cell_style),
                ])

            table = Table(table_data, colWidths=col_widths, repeatRows=1)
            table.setStyle(TableStyle([
                # En-tête
                ("BACKGROUND",    (0, 0), (-1, 0), colors.HexColor("#1a1a2e")),
                ("TEXTCOLOR",     (0, 0), (-1, 0), colors.white),
                # Lignes alternées
                ("ROWBACKGROUNDS", (0, 1), (-1, -1),
                 [colors.white, colors.HexColor("#f5f5f5")]),
                # Grille
                ("GRID",          (0, 0), (-1, -1), 0.5, colors.HexColor("#dddddd")),
                # Alignements
                ("ALIGN",         (3, 0), (3, -1), "CENTER"),
                ("VALIGN",        (0, 0), (-1, -1), "TOP"),
                # Padding généreux
                ("TOPPADDING",    (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
                ("LEFTPADDING",   (0, 0), (-1, -1), 6),
                ("RIGHTPADDING",  (0, 0), (-1, -1), 6),
            ]))
            story.append(table)
            story.append(Spacer(1, 20))

            # ── Fiches détaillées par candidat ────────────────────────────
            story.append(Paragraph("Fiches candidats", styles["Heading2"]))

            for i, c in enumerate(candidates, 1):
                story.append(Spacer(1, 12))
                story.append(Paragraph(f"{i}. {c.name}", bold_style))
                story.append(Paragraph(
                    f"Email : {c.email}  |  Score : {round((c.global_score or 0)*100)}%",
                    small_style
                ))

                if c.skills:
                    story.append(Paragraph(
                        f"Compétences : {', '.join(c.skills[:8])}",
                        body_style
                    ))

                if c.questions:
                    story.append(Spacer(1, 4))
                    story.append(Paragraph("Questions d'entretien suggérées :", bold_style))
                    for q in c.questions[:5]:
                        story.append(Paragraph(f"• {q.question}", body_style))

                story.append(HRFlowable(width="100%", thickness=0.5,
                                        color=colors.HexColor("#eeeeee"), spaceAfter=4))

            doc.build(story)
            return filepath

        except ImportError:
            raise RuntimeError(
                "ReportLab non installé. Lancez : pip install reportlab --break-system-packages"
            )