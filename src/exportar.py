from io import BytesIO

from openpyxl import Workbook
from openpyxl.styles import Font

ANIOS = [2027, 2028, 2029]


def plan_a_excel(trabajo):
    libro = Workbook()

    # Hoja 1: el cultivo de cada recinto en los 3 años
    hoja = libro.active
    hoja.title = "Plan"
    hoja.append(["Recinto", "Hectáreas"] + ANIOS)
    for p in trabajo["plan"]:
        hoja.append([p["id"], p["superficie_ha"]] + p["cultivos"])

    # Hoja 2: hectáreas de cada cultivo en cada año
    resumen = libro.create_sheet("Resumen")
    resumen.append(["Cultivo"] + ANIOS)
    for cultivo in trabajo["hectareas"]:
        fila = [cultivo]
        for t in range(len(ANIOS)):
            total = sum(p["superficie_ha"] for p in trabajo["plan"]
                        if p["cultivos"][t] == cultivo)
            fila.append(round(total, 2))
        resumen.append(fila)

    resumen.append([])
    resumen.append(["Margen esperado 2027 (€)", trabajo["margen_esperado"]])

    # Cabeceras en negrita y columnas más anchas
    for h in libro.worksheets:
        for celda in h[1]:
            celda.font = Font(bold=True)
        h.column_dimensions["A"].width = 28
        h.column_dimensions["B"].width = 14

    # El archivo se crea en memoria, sin guardarlo en disco
    archivo = BytesIO()
    libro.save(archivo)
    archivo.seek(0)
    return archivo