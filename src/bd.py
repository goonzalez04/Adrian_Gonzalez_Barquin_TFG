import os,pathlib
import psycopg
from dotenv import load_dotenv

load_dotenv(pathlib.Path(__file__).resolve().parent.parent / ".env")

def conectar():

    return psycopg.connect(
        host = "localhost", port = os.environ["POSTGRES_PORT"],
        dbname = os.environ["POSTGRES_DB"],
        user = os.environ["POSTGRES_USER"],
        password = os.environ["POSTGRES_PASSWORD"]
    )


if __name__ == "__main__":
    with conectar() as conexion:
        print(conexion.execute("SELECT PostGIS_Version()").fetchone()[0])