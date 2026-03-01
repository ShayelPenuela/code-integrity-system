import os
import pyodbc

def get_connection():
    conn_str = os.environ.get("DB_CONNECTION_STRING")
    return pyodbc.connect(conn_str)