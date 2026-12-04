"""Project package bootstrap.

PyMySQL is used as a pure-Python stand-in for mysqlclient so the project runs
on any platform (including Windows/Python 3.14) without native build tools.
"""

import pymysql

pymysql.install_as_MySQLdb()
