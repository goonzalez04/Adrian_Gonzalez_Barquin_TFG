import json, pathlib
import pandas as pd
from bd import conectar


RUTA_DATOS = pathlib.Path(__file__).resolve().parent.parent / "Datos"
RUTA_ESQUEMA = pathlib.Path(__file__).resolve().parent.parent / "sql" / "esquema.sql"


def insertar(conexion, tabla, df):
    columnas = ", ".join(df.columns)
    huecos = ", ".join(["%s"] * len(df.columns))
    filas = df.astype(object).values.tolist()
    with conexion.cursor() as cursor:
        cursor.executemany(f"INSERT INTO {tabla} ({columnas}) VALUES ({huecos})", filas)
    


def cargar_bd(carpeta = RUTA_DATOS, archivo_parcelas = None, archivo_recintos = None):


    if archivo_parcelas is None:
        archivo_parcelas = carpeta / "Parcelas.csv"
    if archivo_recintos is None:
        archivo_recintos = carpeta / "Parcelas.geojson"

    with conectar() as conexion:
        conexion.execute(RUTA_ESQUEMA.read_text(encoding = "UTF-8"))
        
        maquinaria = pd.read_csv(carpeta / "Costes" / "Maquinaria.csv")
        maquinaria["propia"] = maquinaria["propia"] == "si"

        insertar(conexion, "maquinaria", maquinaria)

        insertar(conexion, "labor", pd.read_csv(carpeta / "Costes" / "Labores.csv"))
        insertar(conexion, "labor_familia", pd.read_csv(carpeta / "Costes" / "Labores_familia.csv"))
        insertar(conexion, "cultivo", pd.read_csv(carpeta / "Cultivos.csv"))
        insertar(conexion, "parametros", pd.read_csv(carpeta / "Parametros.csv"))
        insertar(conexion, "campanias", pd.read_csv(carpeta / "Campanias.csv"))


        # Recintos : id y superficie del CSV y el contorno del GEOJSON
        parcelas = pd.read_csv(archivo_parcelas)
        with open(archivo_recintos, encoding="utf-8") as archivo:
            geojson = json.load(archivo)
        contornos = {f["properties"]["id"]: f["geometry"] for f in geojson["features"]}

        for fila in parcelas.itertuples():
            conexion.execute(
                "INSERT INTO recintos (id, superficie_ha, contorno)"
                " VALUES (%s, %s, ST_SetSRID(ST_GeomFromGeoJSON(%s), 4326))",
                (fila.id, float(fila.superficie_ha), json.dumps(contornos[fila.id]))
            )

        
        # Historial: una fila por recinto y año anterior
        columnas_historial = [col for col in parcelas.columns if col.startswith("anio_")]

        for _, fila in parcelas.iterrows():
            for columna in columnas_historial:
                anio = int(columna.split("_")[1])
                conexion.execute(
                    "INSERT INTO historial (recinto, anio, cultivo) VALUES (%s, %s, %s)",
                    (fila["id"], anio, fila[columna])
                )


if __name__ == "__main__":
    cargar_bd()