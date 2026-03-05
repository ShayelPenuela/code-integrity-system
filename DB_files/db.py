
import os
import pyodbc

def get_connection():
    conn_str = os.getenv("DB_CONNECTION_STRING")
    print("DB:", os.getenv("DB_CONNECTION_STRING"))
    if not conn_str:
        raise Exception("DB_CONNECTION_STRING is empty")
    return pyodbc.connect(conn_str)