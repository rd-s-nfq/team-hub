"""Pruebas del monitor contra el GitHub simulado.

    python -m unittest discover -s pruebas      (desde monitor-pases/)
"""

import http.client
import json
import os
import shutil
import sys
import tempfile
from pathlib import Path
import time
import unittest
import urllib.error
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

if os.environ.get("CI"):  # en la CI, si algo se cuelga, se ve dónde (todos los hilos) y se acaba
    import faulthandler
    faulthandler.dump_traceback_later(600, exit=True)

from mp import clasificar as C  # noqa: E402
from mp import pase as P  # noqa: E402


class TestReglas(unittest.TestCase):
    def test_feature_de_rama(self):
        self.assertEqual(C.feature_de_rama("feature/cibrdr-2311-algo", r"CIBRDR-\d+"), "CIBRDR-2311")
        self.assertEqual(C.feature_de_rama("hotfix/otra", r"CIBRDR-\d+"), "")
        self.assertEqual(C.feature_de_rama("x", "(roto"), "")  # expresión no válida: no revienta

    def test_buscar_dps(self):
        t = "Identificador: DP-KYTL-123\n| DP-KYTL-123 | ok |\nDP-KYTL-9_A."
        self.assertEqual(C.buscar_dps(t, r"DP-KYTL-[A-Z0-9_-]+"), ["DP-KYTL-123", "DP-KYTL-9_A"])

    def test_componentes(self):
        reglas = [{"patron": r"^\.github/", "ignorar": True},
                  {"patron": r"(?P<nombre>[^/]+)\.java$", "tipo": "Java", "subida": "Java"},
                  {"patron": r"^workstation/(?P<nombre>[^/]+)/", "tipo": "Workstation"}]
        fich = [{"ruta": "src/a/Uno.java"}, {"ruta": "workstation/alta/a.xml"}, {"ruta": "workstation/alta/b.js", "estado": "removed"},
                {"ruta": ".github/workflows/x.yml"}, {"ruta": "otra/cosa.txt"}]
        comps, ign = C.componentes(fich, reglas, subida_repo="Estáticos")
        self.assertEqual(ign, 1)
        self.assertEqual([(c["nombre"], c["tipo"], c["subida"], len(c["ficheros"])) for c in comps],
                         [("Uno", "Java", "Java", 1), ("alta", "Workstation", "Estáticos", 2), ("cosa.txt", "", "Estáticos", 1)])
        self.assertFalse(comps[1]["borrado"])

    def test_limpiar_solo_campos_permitidos(self):
        sucio = {"pase": "2026-11-28", "proyectos": [{"nombre": "P", "feature": "CIBRDR-1", "secreto": "x",
                 "componentes": [{"nom": "A", "ficheros": ["ruta/secreta.java"], "token": "t", "cod": "DP-KYTL-1"}, {"nom": ""}],
                 "dps": [{"cod": "DP-KYTL-1", "url": "https://interna", "run": 5}, {"cod": "DP-KYTL-1"}]}]}
        limpio = P.limpiar(sucio)
        self.assertEqual(set(limpio["proyectos"][0]), {"nombre", "feature", "componentes", "dps"})
        self.assertEqual(set(limpio["proyectos"][0]["componentes"][0]), set(P.CAMPOS_COMP))
        self.assertEqual(len(limpio["proyectos"][0]["componentes"]), 1)
        self.assertEqual(limpio["proyectos"][0]["dps"], [{"cod": "DP-KYTL-1", "repo": "", "rama": "", "run": 5, "fecha": ""}])
        self.assertNotIn("ruta/secreta", json.dumps(limpio))
        with self.assertRaises(ValueError):
            P.limpiar({"pase": "28/11/2026", "proyectos": []})


class TestGspYDescriptor(unittest.TestCase):
    def test_gsp_aparta_el_ruido(self):
        from mp import gsp
        a = "# guardado 2026-01-02 10:00:00\nproceso X id=123 version=4\n  paso A x=\"1\"\n  paso B y=\"2\"\nfin\n"
        b = "# guardado 2026-02-03 11:30:00\r\nproceso X id=456 version=5\r\n\tpaso B   y = \"2\"\r\n\tpaso A x=\"1\"\r\nfin\r\n"
        r = gsp.comparar(a, b)
        self.assertTrue(r["sinCambiosReales"])
        self.assertTrue(r["brutas"] >= 6 and r["ruido"]["orden"] and r["ruido"]["generado"] and r["ruido"]["espacios"])
        r = gsp.comparar(a, b.replace('x="1"', 'x="9"'))
        self.assertEqual((r["real"], r["quitadas"][0]["n"], r["anadidas"][0]["n"]), (2, 3, 4))
        # Partir una línea en dos (o juntarlas) tampoco es un cambio.
        self.assertTrue(gsp.comparar("a=1 b=2\nfin", "a=1\nb=2\nfin")["sinCambiosReales"])
        # Ruido propio de Ajustes.
        self.assertTrue(gsp.comparar("x\nsesion=AB", "x\nsesion=CD", {"ruido": [r"sesion=\w+"]})["sinCambiosReales"])
        self.assertTrue(gsp.es_gsp("a/B.GSP") and not gsp.es_gsp("a/b.sql") and gsp.es_gsp("a/b.sql", {"extensiones": "gsp, sql"}))

    def test_descriptor(self):
        from mp import descriptor as D
        self.assertEqual(D.elegir(["README.md", "package.xml", "pom.xml", "package-descriptor.xml", "x/descriptor.xml"]), "package-descriptor.xml")
        self.assertEqual(D.elegir(["pom.xml"]), "")
        x = (b'<?xml version="1.0"?><!DOCTYPE p [<!ENTITY e "x">]><ns:pkg xmlns:ns="urn:x"><items>'
             b'<item path="src\\objetos\\T_UNO.sql"/><item>T_DOS</item><item name="PROC_TRES.gsp"/>'
             b'<carpeta>/opt/inst/gs/MODULO_A</carpeta><lista>T_CINCO.sql, T_SEIS.sql</lista></items></ns:pkg>')
        e = D.leer(x)
        self.assertFalse(e["error"])
        self.assertIn(["pkg/items/item@path", "src\\objetos\\T_UNO.sql"], e["entradas"])
        ind = D.Indice(e["entradas"])
        self.assertEqual(ind.buscar("src/objetos/T_UNO.sql")[0], "ruta")
        self.assertEqual(ind.buscar("otra/src/objetos/t_uno.sql")[0], "final de la ruta")
        self.assertEqual(ind.buscar("otra/T_UNO.sql")[0], "nombre")
        self.assertEqual(ind.buscar("objetos/T_DOS.pkb")[0], "nombre sin extensión")
        self.assertTrue(ind.buscar("procesos/PROC_TRES.gsp"))
        self.assertEqual(ind.buscar("gs/MODULO_A/def.gsp")[0], "carpeta")
        self.assertTrue(ind.buscar("objetos/T_SEIS.sql"))
        self.assertIsNone(ind.buscar("objetos/T_CUATRO.sql"))
        self.assertIsNone(ind.buscar("gs/otro.gsp"))
        self.assertTrue(D.Indice([["c", "Insert_Update PORTFOLIO.gsp"]]).buscar("gs/Insert_Update PORTFOLIO.gsp"))  # «gs» sola no nombra a todos
        self.assertTrue(D.leer(b"<roto")["error"])
        # Como lo guardan las herramientas de Windows: UTF-16 con BOM, cp1252 con entidades sin definir, DTD.
        xml16 = '<?xml version="1.0" encoding="UTF-16"?><PackageDescriptor><Component Name="RDR_Agreements.gsp"/></PackageDescriptor>'
        for datos in (b"\xff\xfe" + xml16.encode("utf-16-le"), xml16.encode("utf-16-le"),
                      '<?xml version="1.0" encoding="windows-1252"?><!DOCTYPE p SYSTEM "x.dtd"><p><c>Año&nbsp;RDR_Agreements.gsp</c></p>'.encode("cp1252"),
                      '<p><c>Año RDR_Agreements.gsp</c></p>'.encode("cp1252")):
            r = D.leer(datos)
            self.assertFalse(r["error"], datos[:40])
            self.assertTrue(any("RDR_Agreements.gsp" in v for _, v in r["entradas"]), r)
            self.assertEqual(D.Indice(r["entradas"]).buscar("gs/RDR_Agreements.gsp")[0], "nombre")
        self.assertEqual(D.elegir(["a/b/PackageDescriptor.xml", "src/PackageDescriptor.xml", "README.md"], en_raiz=False), "src/PackageDescriptor.xml")
        self.assertEqual(D.elegir(["PackageDescriptor.xml", "x.xml"]), "PackageDescriptor.xml")
        # Como el de objetos-gs: <Locations> con carpetas y <Tasks> con un deployGSP por componente. Solo cuentan
        # las tareas (antes las carpetas de <Locations> hacían casar casi todos los ficheros).
        gs = D.leer(b"""<?xml version="1.0"?><PackageDescriptor name="KYTL" version="2.109.0">
          <Locations><Location name="GSDMDataModel" path="workflows/Custom"/><Location name="PackageZip" path="GS"/></Locations>
          <Tasks><unzip description="Unzip package archive temporarily" name="Unzip Package" src="GS.zip" srcLoc="PackageZip"/>
            <!-- Workflow -->
            <deployGSP name="CorpEventACK.gsp" description="Deploy CorpEventACK.gsp Workflow" destLoc="GSDMDataModel" src="workflows/Custom/CorpEventACK.gsp"/>
            <deployGSP name="RDR_PushCorporateEventsByIds.gsp" description="Deploy RDR_PushCorporateEventsByIds.gsp Query" destLoc="GSDMDataModel" src="queries/RDR_PushCorporateEventsByIds.gsp"/>
          </Tasks></PackageDescriptor>""")
        ind = D.Indice(gs["entradas"])
        self.assertEqual(ind.seccion, "tasks")
        fich = ["GS/workflows/Custom/CorpEventACK.gsp", "GS/queries/RDR_PushCorporateEventsByIds.gsp",
                "GS/workflows/Custom/RDR_Agreements.gsp", "GS/workflows/Custom/OLAP_Counterparties.gsp", "GS/sql/EMISORES_REU.sql"]
        self.assertEqual([f for f in fich if ind.buscar(f)], fich[:2])
        self.assertEqual(D.forma(gs["entradas"], fich)["nCasan"], 2)
        p = D.leer_propiedades(b"# x\npackage.name = KYTL\r\npackage.number: 4628\nlargo=a\\\n  b\n! otro\n")
        self.assertEqual(p, {"package.name": "KYTL", "package.number": "4628", "largo": "ab"})
        self.assertEqual(D.clave_paquete(p), "package.number")
        self.assertEqual(D.clave_paquete({"version": "3", "app": "x"}), "version")
        self.assertEqual(D.clave_paquete(p, "package.name"), "package.name")
        solo = D.Indice(e["entradas"], ["item@name"])
        self.assertTrue(solo.buscar("PROC_TRES.gsp") and not solo.buscar("src/objetos/T_UNO.sql"))


class TestSeguridadSinRed(unittest.TestCase):
    def test_xml_sin_entidades(self):
        """Un package descriptor malicioso no expande entidades («billion laughs») ni lee ficheros."""
        from mp import descriptor as D
        bomba = (b'<?xml version="1.0"?><!DOCTYPE l [<!ENTITY a "aaaaaaaaaa"><!ENTITY b "&a;&a;&a;&a;&a;&a;&a;&a;&a;&a;">'
                 b'<!ENTITY c "&b;&b;&b;&b;&b;&b;&b;&b;&b;&b;"><!ENTITY d "&c;&c;&c;&c;&c;&c;&c;&c;&c;&c;">]><x>&d;</x>')
        raiz, _ = D._analizar(bomba)
        self.assertTrue(raiz is None or len(raiz.text or "") < 50)
        raiz, _ = D._analizar(b'<!DOCTYPE x [<!ENTITY e SYSTEM "file:///etc/passwd">]><x>&e;</x>')
        self.assertTrue(raiz is None or "root" not in (raiz.text or ""))
        with self.assertRaises(Exception):
            D._xml(b'<!DOCTYPE x [<!ENTITY e "y">]><x>&e;</x>')
        self.assertEqual(D._analizar(b'<a xmlns="urn:x"><Tasks><t name="X.gsp"/></Tasks></a>')[0].tag, "{urn:x}a")

    def test_curl_sin_token_en_la_linea_de_comandos(self):
        """Con el transporte curl, el token va en un fichero temporal, no en los argumentos (que ven otros procesos)."""
        from mp import curl
        vistos = {}

        class R:
            returncode = 0
            stderr = b""

        def falso(args, **kw):
            vistos["args"] = list(args)
            cab = args[args.index("-H") + 1]
            vistos["fichero"] = open(cab[1:], encoding="utf-8").read() if cab.startswith("@") else ""
            open(args[args.index("-D") + 1], "w").write("HTTP/1.1 200 OK\r\n\r\n")
            open(args[args.index("-o") + 1], "w").write("{}")
            return R()
        orig_run, orig_exe = curl.subprocess.run, curl._exe
        curl.subprocess.run, curl._exe = falso, (lambda: "curl")
        curl._VERSION["curl"] = (8, 5)
        try:
            estado, _, _ = curl.peticion_curl("GET", "https://api.bbva.ghe.com/user", {"Authorization": "Bearer token-secreto"},
                                              None, True, "", "", 10)
        finally:
            curl.subprocess.run, curl._exe = orig_run, orig_exe
        self.assertEqual(estado, 200)
        self.assertNotIn("token-secreto", " ".join(vistos["args"]))
        self.assertIn("token-secreto", vistos["fichero"])
        self.assertIn("=https", vistos["args"])
        if os.name == "nt":
            self.assertIn("--ssl-revoke-best-effort", vistos["args"])

    def test_terceros_sin_cambios(self):
        """El código de terceros que va dentro (Preact + htm y las fuentes) es exactamente el revisado."""
        import hashlib
        import re as _re
        web = Path(__file__).resolve().parent.parent / "web"
        lineas = (web / "vendor" / "LICENCIAS.txt").read_text(encoding="utf-8")
        huellas = _re.findall(r"^([0-9a-f]{64})  (\S+)$", lineas, _re.M)
        self.assertEqual(len(huellas), 4)
        for h, ruta in huellas:
            self.assertEqual(hashlib.sha256((web / ruta).read_bytes()).hexdigest(), h, ruta)
        # Y la interfaz no carga nada de fuera ni usa HTML crudo.
        for f in web.glob("*.js"):
            texto = f.read_text(encoding="utf-8")
            self.assertNotRegex(texto, r"innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function", f.name)
            self.assertNotRegex(texto, r"""(?:src|href)=["']https?://""", f.name)
        self.assertNotRegex((web / "index.html").read_text(encoding="utf-8"), r"https?://")

    def test_secretos_cifrados_en_disco(self):
        from mp import secreto
        if os.name == "nt":
            c = secreto.proteger("token-secreto")
            self.assertTrue(c.startswith(secreto.MARCA) and "token-secreto" not in c)
            self.assertEqual(secreto.desproteger(c), "token-secreto")
        else:
            self.assertEqual(secreto.proteger("x"), "x")
        self.assertEqual(secreto.desproteger("sin-cifrar"), "sin-cifrar")


class TestRamaProduccion(unittest.TestCase):
    """Producción es main (aunque haya una master abandonada); la fijada para el repo manda."""

    def elegir(self, shas, b=None):
        from mp import sincro
        return sincro.Monitor._elegir_base(None, None, "org/repo", shas, b or {"baseProduccion": "master"}, "develop", [])

    def test_main_siempre(self):
        self.assertEqual(self.elegir({"master": "a", "main": "b", "develop": "c"}), "main")
        self.assertEqual(self.elegir({"main": "b"}), "main")

    def test_sin_main_o_fijada(self):
        self.assertEqual(self.elegir({"master": "a", "develop": "c"}), "master")
        self.assertEqual(self.elegir({"develop": "c"}), "develop")
        self.assertEqual(self.elegir({"master": "a", "main": "b"}, {"basesRepo": {"org/repo": "master"}}), "master")


class TestRed(unittest.TestCase):
    """Proxy de la red: lo que nombra el PAC, el formato del registro y la prueba de conexión."""

    def test_pac_y_normalizar(self):
        from mp import red
        d = tempfile.mkdtemp()
        try:
            pac = Path(d) / "proxy.pac"
            pac.write_text('function FindProxyForURL(u, h) { if (isPlainHostName(h)) return "DIRECT";\n'
                           ' if (dnsDomainIs(h, ".ghe.com")) return "PROXY proxy1.empresa.local:8080; PROXY proxy2.empresa.local:3128";\n'
                           ' return "PROXY proxy1.empresa.local:8080"; }', encoding="utf-8")
            self.assertEqual(red._proxies_del_pac(pac.as_uri()), ["proxy1.empresa.local:8080", "proxy2.empresa.local:3128"])
        finally:
            shutil.rmtree(d, ignore_errors=True)
        self.assertEqual(red._normal("http=p.local:80;https=p.local:8443"), "http://p.local:8443")
        self.assertEqual(red._normal("p.local:8080"), "http://p.local:8080")
        self.assertEqual(red._normal("http://p.local:8080"), "http://p.local:8080")

    def test_detectar_por_proxy(self):
        """Un servidor al que solo se llega por un proxy: se prueba cada candidato y gana el que contesta."""
        import http.server, threading
        from unittest import mock
        from mp import red

        class Proxy(http.server.BaseHTTPRequestHandler):
            def do_GET(self):
                ok = self.path.startswith("http://servidor-interno.invalid/")
                self.send_response(401 if ok else 502)
                self.end_headers()
            def log_message(self, *a):
                pass
        srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Proxy)
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        try:
            bueno = "http://127.0.0.1:%d" % srv.server_address[1]
            with mock.patch.object(red, "candidatos", return_value=["http://127.0.0.1:9", bueno]):
                self.assertEqual(red.detectar("http://servidor-interno.invalid/api/"), (bueno, 2))
            with mock.patch.object(red, "candidatos", return_value=["http://127.0.0.1:9"]):
                self.assertEqual(red.detectar("http://servidor-interno.invalid/api/")[0], None)
        finally:
            srv.shutdown()

    def test_jira_sin_red_lo_dice(self):
        """Con sesión en el navegador pero sin llegar a Jira, el inicio de sesión no se queda esperando."""
        from mp import navegador
        from mp.ghe import ErrorGHE

        class WS:
            reusado = True
            def llamar(self, m, *a):
                return {"cookies": [{"name": "JSESSIONID", "value": "x", "domain": "jira.invalid", "path": "/"}]}
            def cerrar(self):
                pass

        class Nav:
            exe = "chrome"
            def __init__(self, *a, **k):
                pass
            def abrir(self, *a, **k):
                return WS()
            def matar(self):
                pass

        def probar(cab):
            raise ErrorGHE("No se encuentra el servidor.", pista="Revisa la VPN.", red=True)
        orig = navegador.Navegador
        navegador.Navegador = Nav
        try:
            t0 = time.time()
            with self.assertRaises(navegador.ErrorNavegador) as cm:
                navegador.iniciar_sesion("perfil", "https://jira.invalid/", "https://jira.invalid/rest/api/2/myself", probar, espera=30)
            self.assertLess(time.time() - t0, 5)
            self.assertIn("no consigue conectar con Jira", str(cm.exception))
        finally:
            navegador.Navegador = orig


class TestNavegador(unittest.TestCase):
    def test_si_chrome_no_arranca_se_usa_el_siguiente(self):
        """Chrome primero; si no arranca o no deja leer la sesión, el siguiente (Edge), con su propio perfil."""
        from mp import navegador
        real = navegador.buscar_navegador()
        if not real:
            self.skipTest("hace falta Edge, Chrome o Chromium")
        d = Path(tempfile.mkdtemp(prefix="mp-nav-"))
        roto = d / ("chrome.cmd" if os.name == "nt" else "chrome")
        roto.write_text("@exit 1\n" if os.name == "nt" else "#!/bin/sh\nexit 1\n")
        roto.chmod(0o755)
        antes = navegador.buscar_navegadores
        navegador.buscar_navegadores = lambda propio="", preferido="": [str(roto), real]
        try:
            nav = navegador.Navegador(d / "perfil")
            ws = nav.abrir("about:blank", visible=False, espera=10)
            self.assertTrue(ws.llamar("Browser.getVersion").get("product"))
            try:
                ws.llamar("Browser.close")
            except Exception:
                pass
            ws.cerrar()
            nav.matar()
        finally:
            navegador.buscar_navegadores = antes
            shutil.rmtree(d, ignore_errors=True)


class TestConGitHubSimulado(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.dir = tempfile.mkdtemp(prefix="mp-test-")
        os.environ["MONITOR_PASES_DIR"] = cls.dir
        from mp import demo
        from mp.config import Config
        from mp.servidor import App
        from mp.sincro import Monitor
        cls.pedidas = []
        cls.srv_ghe, puerto, cls.datos = demo.arrancar(pedidas=cls.pedidas)
        from mp import demo_jira
        cls.srv_jira, url_jira, cls.datos_jira = demo_jira.arrancar(cls.datos)
        cfg = Config()
        c = demo.config_demo(puerto, url_jira)
        c["bbva"]["token"] = "demo"
        cfg.actualizar(c)
        cls.cfg, cls.mon = cfg, Monitor(cfg)
        cls.mon.sincronizar()
        cls.app = App(cfg, cls.mon, 0)
        cls.app.puerto = 0
        cls.http = App(cfg, cls.mon, 0)
        cls.srv = cls.http.servir()
        cls.http.puerto = cls.srv.server_address[1]
        cls.srv.RequestHandlerClass = cls.http.manejador()  # con el puerto real para la comprobación de Host

    @classmethod
    def tearDownClass(cls):
        for srv in (cls.srv, cls.srv_ghe, cls.srv_jira):
            srv.shutdown()
            srv.server_close()
        shutil.rmtree(cls.dir, ignore_errors=True)

    def test_sincronizacion(self):
        s = self.mon.sincro
        self.assertEqual(s["estado"], "ok")
        r = self.mon.resumen()
        feats = {p["feature"] for p in r["proyectos"]}
        self.assertTrue({"CIBRDR-2311", "CIBRDR-2405", "CIBRDR-2442", "CIBRDR-2470", "CIBRDR-2488"} <= feats)
        merg = [x for x in r["ramas"] if x["mergeada"] and not x.get("release") and x.get("featureRama")]
        self.assertEqual([x["id"] for x in merg], ["equipo-demo/rdr-cadenas:feature/CIBRDR-2405-informe-regulatorio"])

    def test_repos_filtrados_por_propiedad(self):
        from mp.sincro import cliente_bbva
        repos = self.mon.resumen()["repos"]
        todos = [r for r in self.datos.repos.values()]
        del_equipo = {r["full"] for r in todos if r["props"]["uuaa"] == "KYTL0000"}
        self.assertLess(len(del_equipo), len(todos))  # hay repos de otras UUAA en la organización
        self.assertEqual({r["nombre"] for r in repos}, del_equipo)
        self.assertTrue(all(r["propiedades"].get("uuaa") == "KYTL0000" for r in repos))
        self.assertTrue(any(r["lenguaje"] for r in repos))
        # Un GitHub sin la API de propiedades: la búsqueda de repositorios entiende la misma consulta.
        self.datos.sin_propiedades = True
        try:
            cli = cliente_bbva(self.cfg.get())
            vistos = self.mon._descubrir(cli, self.cfg.get()["bbva"])
        finally:
            self.datos.sin_propiedades = False
        self.assertEqual({r["full_name"] for r in vistos}, del_equipo)
        self.assertTrue(any("/search/repositories" in p for m, p, h in self.pedidas))

    def test_sincroniza_entera_aunque_busque_los_repos_con_la_busqueda(self):
        # Sin la API de propiedades (p. ej. el token no tiene read:org) los repos se buscan con la búsqueda,
        # que tiene su propia cuota de 30 por minuto: no es la cuota general y no debe pausar la sincronización.
        from mp.config import Config
        from mp.sincro import Monitor
        dir_ = tempfile.mkdtemp(prefix="mp-busqueda-")
        antes_env = os.environ["MONITOR_PASES_DIR"]
        os.environ["MONITOR_PASES_DIR"] = dir_
        self.datos.sin_propiedades = True
        try:
            cfg = Config()
            cfg.actualizar(self.cfg.get())
            mon = Monitor(cfg)
            mon.sincronizar()
            self.assertEqual(mon.sincro["estado"], "ok", mon.sincro)
            self.assertEqual(mon.sincro["repos"][0], len(self.mon.repos))
        finally:
            self.datos.sin_propiedades = False
            os.environ["MONITOR_PASES_DIR"] = antes_env
            shutil.rmtree(dir_, ignore_errors=True)

    def test_config_olvida_github_nfq(self):
        """La app ya no se conecta a GitHub NFQ: un config.json con esa sección (y su token) la pierde al arrancar."""
        from mp.config import Config
        dir_ = tempfile.mkdtemp(prefix="mp-nfq-")
        antes_env = os.environ["MONITOR_PASES_DIR"]
        os.environ["MONITOR_PASES_DIR"] = dir_
        try:
            with open(os.path.join(dir_, "config.json"), "w", encoding="utf-8") as f:
                json.dump({"nfq": {"repo": "rd-s-nfq/pases-datos", "token": "secreto"}, "bbva": {"diasActividad": 30}}, f)
            c = Config()
            self.assertNotIn("nfq", c.get())
            with open(os.path.join(dir_, "config.json"), encoding="utf-8") as f:
                guardado = json.load(f)
            self.assertNotIn("nfq", guardado)
            self.assertEqual(guardado["bbva"]["diasActividad"], 30)
        finally:
            os.environ["MONITOR_PASES_DIR"] = antes_env
            shutil.rmtree(dir_, ignore_errors=True)

    def test_jira_con_el_navegador(self):
        """Sin tokens: se entra con el navegador (SSO) y la app recoge la cookie; si caduca, se renueva sin ventana."""
        from mp import navegador
        from mp.jira import Jira
        if not navegador.buscar_navegador():
            self.skipTest("hace falta Edge, Chrome o Chromium")
        j = Jira(self.cfg, self.mon)
        j.perfil = Path(self.dir) / "perfil-navegador"
        self.datos_jira.sso_automatico = True
        try:
            usado = {}
            cab, yo = j._por_navegador(False, espera=40, nuevo=True, usado=usado)
            self.assertEqual(usado["exe"], navegador.buscar_navegador())  # se recuerda con cuál se ha entrado
            j.nav_ultimo = usado["exe"]
            j.guardar()
            self.assertEqual(Jira(self.cfg, self.mon).nav_ultimo, usado["exe"])
            v = j.vista()
            self.assertTrue(v["entrar"].endswith("/secure/ViewProfile.jspa") and v["navegador"] and "/" not in v["navegador"])
            self.assertIn("JSESSIONID=", cab)
            self.assertEqual(yo["name"], "usuario-demo")
            j._iniciada(("cookie", cab), yo)
            j.metodo = "navegador"
            self.assertEqual(j.publica()["metodo"], "navegador")
            # La sesión caduca en Jira: no se comprueba nada por detrás, se pide entrar (el botón abre el navegador).
            self.datos_jira.sesiones.clear()
            with self.assertRaises(Exception):
                j._cliente().get("rest/api/2/myself")
            self.assertEqual(j.publica()["estado"], "sin sesión")
            self.assertIn("caducado", j.publica()["aviso"])
            # Al arrancar la app: ni comprueba ni abre nada; queda lista para abrir el navegador de primeras.
            j2 = Jira(self.cfg, self.mon)
            j2.perfil, j2.metodo = j.perfil, "navegador"
            t0 = time.time()
            self.assertFalse(j2.iniciar_guardada())
            self.assertLess(time.time() - t0, 1)
            self.assertEqual(j2.sesion["estado"], "sin sesión")
            cab, yo = j2._por_navegador(False, espera=40)  # (en la prueba, el SSO entra solo)
            j2._iniciada(("cookie", cab), yo)
            # Cookie copiada a mano: vale el valor suelto de JSESSIONID.
            sid = next(iter(self.datos_jira.sesiones))
            self.assertEqual(j2._probar(("cookie", "JSESSIONID=" + sid))["name"], "usuario-demo")
            # Desconectar borra la sesión del navegador de la app.
            j2.cerrar()
            self.assertFalse(j.perfil.exists())
        finally:
            self.datos_jira.sso_automatico = False

    def test_jira_navegador_sin_pestanas_en_cadena(self):
        """Probar una cookie nunca abre otro navegador (eso abría pestañas sin fin), la comprobación sin ventana
        se rinde pronto si hace falta entrar, una renovación fallida no se repite y un navegador de la app que
        ya está abierto se reutiliza sin abrirle pestañas."""
        from mp import navegador
        from mp.jira import Jira
        if not navegador.buscar_navegador():
            self.skipTest("hace falta Edge, Chrome o Chromium")
        j = Jira(self.cfg, self.mon)
        j.perfil = Path(self.dir) / "perfil-cadena"
        j.metodo = "navegador"
        llamadas = []
        real = navegador.iniciar_sesion
        navegador.iniciar_sesion = lambda *a, **k: llamadas.append(k.get("visible")) or real(*a, **k)
        try:
            with self.assertRaises(Exception):
                j._probar(("cookie", "JSESSIONID=caducada"))
            self.assertEqual(llamadas, [])  # ni un navegador
            t0 = time.time()
            with self.assertRaises(Exception):
                j._por_navegador(False, espera=60)  # sin SSO automático: hace falta entrar
            self.assertLess(time.time() - t0, 30)
            j._iniciada(("cookie", "JSESSIONID=caducada"), {"name": "x"})
            n = len(llamadas)
            for _ in range(3):  # la sincronización hace muchas llamadas: ninguna abre un navegador
                with self.assertRaises(Exception):
                    j._cliente().get("rest/api/2/myself")
            self.assertEqual(len(llamadas) - n, 0)
        finally:
            navegador.iniciar_sesion = real
        # Un navegador de la app ya abierto: sin ventana, solo se leen sus cookies (no se abren pestañas).
        nav = navegador.Navegador(j.perfil)
        ws = nav.abrir("about:blank", visible=False)
        try:
            paginas = lambda: [t for t in ws.llamar("Target.getTargets")["targetInfos"] if t["type"] == "page"]
            antes = len(paginas())
            ws2 = navegador.Navegador(j.perfil).abrir("about:blank", visible=False)
            self.assertTrue(ws2.reusado)
            ws2.cerrar()
            self.assertEqual(len(paginas()), antes)
        finally:
            try:
                ws.llamar("Browser.close")
            except Exception:
                pass
            ws.cerrar()
            nav.matar()

    def test_jira_como_el_de_bbva(self):
        """En Ajustes pone RDR, que no existe (las versiones están en CIBRDR), y el campo de la release no se
        llama tech-version: se encuentran el proyecto por sus versiones y el campo por sus valores."""
        from mp.jira import Jira
        d = self.datos_jira
        d.release_en_fixversion = True  # sin tech-version: la release va en Fix Version/s (y en JQL es «fixVersion»)
        self.cfg.actualizar({"jira": {"proyectoReleases": "RDR"}})
        try:
            j = Jira(self.cfg, self.mon)
            j.ruta = Path(self.dir) / "jira-bbva.json"
            j.issues, j.features, j.campos, j.no_existen = {}, {}, {}, set()
            j._iniciada(("token", "un-token"), {"name": "u"})
            self.assertTrue(j.sincronizar(completa=True))
            self.assertEqual(j.sincro["estado"], "ok", j.sincro)
            self.assertEqual(j.campos["techVersion"]["id"], "fixVersions")
            self.assertEqual(j.campos["techVersion"]["jql"], "fixVersion")
            self.assertEqual(j.campos["techVersion"]["detectado"], "por valores")
            v = j.vista()
            self.assertEqual(v["proyectoReleases"], "CIBRDR")
            r = next(x for x in v["releases"] if x["nombre"] == "2.108.0")
            self.assertIn("RDR-999", v["relHistorias"][r["id"]])
            inf = j.diagnostico()["informe"]
            self.assertEqual(inf["releases"]["proyecto"], "CIBRDR")
            self.assertTrue(any(p["proyecto"] == "RDR" and not p["existe"] for p in inf["releases"]["probados"]))
            self.assertTrue(any(x["prueba"] == "buscar una clave" and x["ok"] for x in inf["pruebas"]))
        finally:
            d.release_en_fixversion = False
            self.cfg.actualizar({"jira": {"proyectoReleases": "CIBRDR"}})

    def test_jira_proyectos_en_desarrollo_y_los_de_nfq(self):
        """Proyectos = Features y Tasks de CIBRDR que no están en Deployed; se marcan los de NFQ."""
        from mp.jira import Jira
        j = Jira(self.cfg, self.mon)
        j.ruta = Path(self.dir) / "jira-nfq.json"
        j._iniciada(("token", "un-token"), {"name": "u"})
        self.assertTrue(j.sincronizar(completa=True))
        self.assertEqual(j.sincro["estado"], "ok", j.sincro)
        v = j.vista()
        des = {x["k"]: x for x in v["desarrollo"]}
        self.assertEqual(v["desarrolloInfo"]["consulta"], "completa")
        self.assertTrue(des and all(x["t"] in ("Feature", "Task") for x in des.values()))
        # Deployed y Discarded están, pero en el histórico.
        self.assertTrue(all(x["fin"] == (x["e"] in ("Deployed", "Discarded")) for x in des.values()))
        self.assertTrue(des["CIBRDR-2628"]["fin"] and des["CIBRDR-2621"]["e"] == "Discarded")
        self.assertIn("Task", {x["t"] for x in des.values()})
        self.assertIn("CIBRDR-2600", des)          # en desarrollo aunque no tenga ramas

        # Marcar los de NFQ: se guardan (solo claves válidas) y sus datos se leen aunque no tengan ramas.
        r = j.guardar_nfq(["CIBRDR-2600", "cibrdr-2311", "no vale"], "alguien")
        self.assertEqual(r["claves"], ["CIBRDR-2311", "CIBRDR-2600"])
        for _ in range(200):
            if not j._en_curso and "CIBRDR-2600" in j.features:
                break
            time.sleep(0.1)
        self.assertIn("CIBRDR-2600", j.features)
        self.assertEqual(Jira(self.cfg, self.mon).__class__, Jira)
        j2 = Jira(self.cfg, self.mon)
        j2.ruta = j.ruta
        from mp.config import leer_json
        self.assertEqual(leer_json(j.ruta)["nfq"]["claves"], ["CIBRDR-2311", "CIBRDR-2600"])

    def test_jira_historias_features_y_releases(self):
        from mp.ghe import ErrorGHE
        from mp.demo_jira import RESUMENES
        j = self.app.jira
        with self.assertRaises(ErrorGHE):
            j.conectar(token="mal")
        j.conectar(token="un-token")
        for _ in range(200):  # conectar sincroniza en segundo plano
            if j.sincro.get("estado") in ("ok", "error") and not j._en_curso:
                break
            time.sleep(0.1)
        self.assertEqual(j.sincro["estado"], "ok", j.sincro)
        self.assertEqual(j.campos["feature"]["nombre"], "Feature Link")
        self.assertEqual(j.campos["techVersion"]["nombre"], "tech-version")
        v = j.vista()
        # Historias citadas en los commits, con su feature.
        _, historias = j.claves_de_github()
        self.assertTrue(historias and all(k.startswith("RDR-") for k in historias))  # sin las de los DPs (DP-KYTL-…)
        self.assertTrue(all(k in v["issues"] for k in historias))
        self.assertEqual(v["issues"]["RDR-1000"]["f"], "CIBRDR-2311")
        # Features: nombre, historias y SDATOOL (en un enlace, en un enlace remoto o ninguno).
        f = v["features"]["CIBRDR-2311"]
        self.assertTrue(f["s"] and f["h"])
        donde = {x.get("sdDonde") or "" for x in v["features"].values()}
        self.assertIn("enlace «relates to»", donde)
        self.assertIn("enlace «SDA project - Feature»", donde)  # como en el Jira de BBVA
        # Una rama sin el código en el nombre: su proyecto sale de las historias de sus commits (Feature Link).
        rama = self.mon.ramas["equipo-demo/rdr-workstation:feature/carga-nocturna"]
        self.assertEqual(rama["featureRama"], "")
        self.assertEqual(rama["feature"], "CIBRDR-2470")
        self.assertIn("CIBRDR-2470", {p["feature"] for p in self.mon.resumen()["proyectos"]})
        self.assertIn("enlace remoto", donde)
        self.assertIn("", donde)
        self.assertTrue(all(x["sd"][0].startswith(("SDATOOL-", "SDAPRJ-")) for x in v["features"].values() if x.get("sd")))
        # Releases de RDR con sus historias por tech-version (y la que no tiene commits).
        r = next(x for x in v["releases"] if x["nombre"] == "2.108.0")
        self.assertFalse(r["publicada"])
        self.assertIn("RDR-999", v["relHistorias"][r["id"]])
        # Una clave que no existe en Jira se apunta y no rompe la consulta del resto.
        res = j._por_claves(j._cliente(), ["RDR-1000", "XYZ-1"], ["summary"])
        self.assertEqual([i["key"] for i in res], ["RDR-1000"])
        self.assertIn("XYZ-1", j.no_existen)
        # El diagnóstico no lleva contenido de Jira: ni títulos ni descripciones.
        d = j.diagnostico()
        texto = json.dumps(d["informe"], ensure_ascii=False)
        self.assertFalse([x for x in RESUMENES if x in texto])
        self.assertNotIn("Descripción de", texto)
        self.assertNotIn("Usuario demo", texto)
        self.assertEqual(d["informe"]["releases"]["proyecto"], "CIBRDR")
        self.assertGreater(d["informe"]["sdatool"]["conSdatool"], 0)

    def test_se_cierra_al_cerrar_la_ultima_pestana(self):
        import threading
        from mp.servidor import App
        app = App(self.cfg, self.mon, 0)
        cerrada = threading.Event()
        app.vigilar(cerrada.set, gracia=1, perdida=600, sin_abrir=600)
        app.latido("a")
        app.latido("b")
        app.adios("a")
        self.assertFalse(cerrada.wait(3.5))  # queda otra pestaña
        app.adios("b")
        app.latido("b2")  # recarga: vuelve antes de la gracia
        self.assertFalse(cerrada.wait(3.5))
        app.adios("b2")
        self.assertTrue(cerrada.wait(6))
        # Una pestaña que deja de dar señales (el navegador se cerró de golpe) también cuenta como cerrada.
        app2 = App(self.cfg, self.mon, 0)
        cerrada2 = threading.Event()
        app2.vigilar(cerrada2.set, gracia=0, perdida=1, sin_abrir=600)
        app2.latido("x")
        self.assertTrue(cerrada2.wait(8))

    def test_adios_por_http_lleva_la_clave_en_la_url(self):
        host = "127.0.0.1:%d" % self.http.puerto
        self.http.latido("p1")
        c = http.client.HTTPConnection("127.0.0.1", self.http.puerto, timeout=5)
        c.request("POST", "/api/adios?clave=mala", body='{"id":"p1"}', headers={"Host": host})
        self.assertEqual(c.getresponse().status, 403)
        c = http.client.HTTPConnection("127.0.0.1", self.http.puerto, timeout=5)
        c.request("POST", "/api/adios?clave=" + self.http.clave, body='{"id":"p1"}', headers={"Host": host})
        self.assertEqual(c.getresponse().status, 200)
        self.assertNotIn("p1", self.http.pestanas)

    def test_dp_frente_a_produccion(self):
        """Lo que trae un DP frente a producción: sin lo que ya está igual en producción, con lo que producción
        tiene y la release no, recalculado si producción cambia y congelado cuando la release entra."""
        from mp.config import Config
        from mp.pase import propuesta
        from mp.sincro import Monitor
        dir_ = tempfile.mkdtemp(prefix="mp-dp-")
        antes_env = os.environ["MONITOR_PASES_DIR"]
        os.environ["MONITOR_PASES_DIR"] = dir_
        full = "equipo-demo/rdr-objetos-gs"
        repo = self.datos.repos[full]
        rel = repo["ramas"]["release/2.108.0"]
        master_antes, commits_antes = repo["ramas"]["main"]["sha"], list(rel["commits"])
        try:
            cfg = Config()
            cfg.actualizar(self.cfg.get())
            mon = Monitor(cfg)
            mon.sincronizar()
            k, info = next((k, v) for k, v in mon.dps_info.items() if v["repo"] == full and v.get("release") == "2.108.0")
            self.assertEqual(info["frente"], "main")
            self.assertEqual(info["frenteSha"], master_antes)
            self.assertTrue(info["comprobadoContenido"] and info["mergeBase"])
            iguales = [f["ruta"] for f in info["ficheros"] if f.get("igualProduccion")]
            self.assertEqual(len(iguales), 1)  # ya estaba igual en producción: no es un cambio del DP
            d = mon.dp(full, info["cod"])
            self.assertFalse(any(iguales[0] in c["ficheros"] for c in d["componentes"]))
            sp = info["soloProduccion"]  # producción tiene un hotfix que la release no lleva, en un fichero que el DP cambia
            self.assertEqual(sp["commits"], 1)
            self.assertTrue(sp["enComun"] and sp["enComun"][0] in {f["ruta"] for f in info["ficheros"]})
            # Las features del DP salen de sus commits.
            self.assertTrue(info["features"] and all(f.startswith("CIBRDR-") for f in info["features"]))
            # El pase usa el DP de la release que lleva la feature, no el de la rama de la feature.
            comps = [c for p in propuesta(mon, info["features"]) for c in p["componentes"] if c["repo"] == full]
            self.assertTrue(any(c["cod"] == info["cod"] and c["dpDe"] == "release 2.108.0" for c in comps))
            # Un componente cuyo código ya está igual en producción se marca (no hay nada que desplegar).
            ya = [c for c in comps if iguales[0] in c["ficheros"]]
            self.assertTrue(ya and all(c["yaEnProduccion"] and c["com"] == "Ya está igual en producción" for c in ya))
            # Producción avanza: se recalcula frente al nuevo commit de producción.
            repo["ramas"]["main"]["sha"] = "f" * 40
            self.datos.versiones[(full, "f" * 40)] = self.datos.versiones[(full, master_antes)]
            mon.sincronizar()
            info2 = mon.dps_info[k]
            self.assertEqual(info2["frenteSha"], "f" * 40)
            self.assertFalse(info2["congelado"])
            # La release entra en producción: se congela con lo último calculado.
            rel["commits"] = []
            repo["ramas"]["main"]["sha"] = "e" * 40
            self.datos.versiones[(full, "e" * 40)] = self.datos.versiones[(full, master_antes)]
            mon.sincronizar()
            info3 = mon.dps_info[k]
            self.assertTrue(info3["congelado"])
            self.assertEqual(info3["frenteSha"], "f" * 40)
            self.assertEqual(len(info3["ficheros"]), len(info["ficheros"]))
        finally:
            repo["ramas"]["main"]["sha"], rel["commits"] = master_antes, commits_antes
            os.environ["MONITOR_PASES_DIR"] = antes_env
            shutil.rmtree(dir_, ignore_errors=True)

    def test_cuota_pausa_y_sigue_donde_lo_dejo(self):
        from mp.config import Config
        from mp.sincro import Monitor, RESERVA_CUOTA
        dir_ = tempfile.mkdtemp(prefix="mp-cuota-")
        antes_env = os.environ["MONITOR_PASES_DIR"]
        os.environ["MONITOR_PASES_DIR"] = dir_
        try:
            cfg = Config()
            cfg.actualizar(self.cfg.get())
            mon = Monitor(cfg)
            total = len(self.mon.repos)
            caras = lambda desde: sum(1 for m, p, h in self.pedidas[desde:] if any(x in p for x in ("/compare/", "/check-suites/", "/logs", "/jobs")))
            self.datos.cuota = RESERVA_CUOTA + 400  # da para unos cuantos repos, no para todos
            n0 = len(self.pedidas)
            mon.sincronizar()
            primera = caras(n0)
            s = mon.sincro
            self.assertEqual(s["estado"], "pausada")
            self.assertTrue(s.get("reanuda") and s["errores"] == [])  # la cuota no es un error de cada repo
            self.assertTrue(0 < s["repos"][0] < total, s["repos"])
            self.assertGreaterEqual(self.datos.cuota, 0)
            self.assertLessEqual(self.datos.cuota, RESERVA_CUOTA + 10)  # para en la reserva, no la gasta
            hechos = s["repos"][0]
            self.assertTrue(mon.resumen()["sincro"]["primeraCarga"])
            self.assertTrue(any(r["repo"] in {k for k, v in mon.repos.items() if not v.get("pendiente")} for r in mon.ramas.values()))
            self.assertEqual(len(mon.repos), total)  # los pendientes se ven igual (marcados como pendientes)
            self.assertEqual(sum(1 for r in mon.repos.values() if r.get("pendiente")), total - hechos)
            # Al volver la cuota sigue y termina; lo ya leído no se vuelve a pagar.
            self.datos.cuota = None
            n0 = len(self.pedidas)
            mon.sincronizar()
            self.assertEqual(mon.sincro["estado"], "ok")
            self.assertEqual(mon.sincro["repos"], [total, total])
            self.assertFalse(any(r.get("pendiente") for r in mon.repos.values()))
            self.assertFalse(mon.resumen()["sincro"]["primeraCarga"])
            segunda = caras(n0)
            # Desde cero (otra carpeta) cuesta lo mismo que las dos juntas: nada se ha pagado dos veces.
            dir2 = tempfile.mkdtemp(prefix="mp-cuota2-")
            os.environ["MONITOR_PASES_DIR"] = dir2
            cfg2 = Config()
            cfg2.actualizar(self.cfg.get())
            n0 = len(self.pedidas)
            Monitor(cfg2).sincronizar()
            shutil.rmtree(dir2, ignore_errors=True)
            self.assertGreater(primera, 0)
            # Solo se repite lo que estaban leyendo los repos en marcha cuando se acabó la cuota (POOL_REPOS a la vez).
            from mp.sincro import POOL_REPOS
            self.assertLessEqual(primera + segunda, caras(n0) + POOL_REPOS * 6)
        finally:
            self.datos.cuota = None
            os.environ["MONITOR_PASES_DIR"] = antes_env
            shutil.rmtree(dir_, ignore_errors=True)

    def test_dps_de_las_tres_fuentes(self):
        fuentes = {d["fuente"] for x in self.mon.resumen()["ramas"] for d in x["dps"]}
        self.assertEqual(fuentes, {"resumen", "anotación", "log"})

    def test_token_no_va_al_almacen_de_logs(self):
        blobs = [h for m, p, h in self.pedidas if p.startswith("/blob/")]
        self.assertTrue(blobs)
        self.assertFalse([h for h in blobs if h.get("Authorization")])

    def test_segunda_sincronizacion_usa_etag(self):
        antes = len(self.pedidas)
        self.mon.sincronizar()
        self.assertEqual(self.mon.sincro["estado"], "ok")
        a_bbva = [p for m, p, h in self.pedidas[antes:] if "/contents/" not in p]
        self.assertEqual(self.mon.sincro["ahorradas"], len(a_bbva))  # todo 304
        # Las listas de varias páginas siguen enteras aunque GitHub conteste 304 (sin cabecera Link).
        self.assertEqual(len(self.mon.repos), sum(1 for r in self.datos.repos.values() if r["props"]["uuaa"] == "KYTL0000"))

    def test_propuesta_guardar_y_descargar(self):
        prop = self.app.rutas("POST", "/api/propuesta", {}, {"features": ["CIBRDR-2311"]})["proyectos"][0]
        self.assertTrue(prop["componentes"])
        java = [c for c in prop["componentes"] if c["tipo"] == "Java"]
        self.assertTrue(java and all(c["cod"].startswith("DP-KYTL-") for c in java))
        g = self.app.rutas("POST", "/api/pase/guardar", {}, {"pase": {"pase": "2026-12-05", "proyectos": [prop]}})
        self.assertTrue(os.path.exists(g["ruta"]))
        r = self.app.rutas("POST", "/api/pase/descargar", {}, {"pase": {"pase": "2026-12-05", "proyectos": [prop]}})
        with open(r["ruta"], encoding="utf-8") as f:
            doc = json.load(f)
        self.assertEqual((doc["formato"], doc["pase"]), ("rdr-coding/web-1", "2026-12-05"))
        self.assertEqual(doc["grupos"][0]["feature"], "CIBRDR-2311")
        self.assertEqual(set(doc["grupos"][0]["componentes"][0]), {"nom", "tipo", "subida", "cod", "resp"})
        texto = json.dumps(doc)
        for prohibido in ("ficheros", "rama", "commit", "src/main/java", "equipo-demo/"):
            self.assertNotIn(prohibido, texto)

    def test_commits_y_diferencias(self):
        cs = self.app.rutas("GET", "/api/commits", {}, {})["commits"]
        self.assertTrue(cs and all(c["sha"] and c["repo"] for c in cs))
        c = next(x for x in cs if x["features"] and x["dps"])
        d = self.app.rutas("GET", "/api/commit", {"repo": c["repo"], "sha": c["sha"]}, {})
        self.assertTrue(d["ficheros"])
        f = d["ficheros"][0]
        self.assertTrue(f["patch"].startswith("@@"))
        self.assertEqual(d["stats"]["additions"], sum(x["mas"] for x in d["ficheros"]))
        # La segunda vez sale de la caché en disco: no se pide a GitHub.
        antes = len(self.pedidas)
        self.app.rutas("GET", "/api/commit", {"repo": c["repo"], "sha": c["sha"]}, {})
        self.assertEqual(len(self.pedidas), antes)
        # Rama frente a producción y fichero completo antes y después.
        rid = next(r["id"] for r in self.mon.ramas.values() if r["repo"].endswith("rdr-javas") and not r["esBase"] and not r["mergeada"])
        dr = self.app.rutas("GET", "/api/diff-rama", {"id": rid}, {})
        self.assertTrue(dr["ficheros"] and dr["baseSha"])
        mod = next(x for x in dr["ficheros"] if x["estado"] == "modified")
        despues = self.app.rutas("GET", "/api/fichero", {"repo": dr["repo"], "ref": dr["sha"], "ruta": mod["ruta"]}, {})
        antes_f = self.app.rutas("GET", "/api/fichero", {"repo": dr["repo"], "ref": dr["baseSha"], "ruta": mod["ruta"]}, {})
        self.assertTrue(despues["existe"] and antes_f["existe"])
        self.assertNotEqual(despues["texto"], antes_f["texto"])
        with self.assertRaises(ValueError):
            self.app.rutas("GET", "/api/commit", {"repo": "otra/repo", "sha": c["sha"]}, {})
        with self.assertRaises(ValueError):
            self.app.rutas("GET", "/api/fichero", {"repo": dr["repo"], "ref": dr["sha"], "ruta": "../secreto"}, {})

    def test_config_del_equipo(self):
        eq = self.app.rutas("GET", "/api/config/equipo", {}, {})["equipo"]
        self.assertNotIn("token", json.dumps(eq))
        self.assertIn("reglas", eq)
        # Lo propio se guarda como diferencia respecto a lo del equipo.
        with open(os.path.join(self.dir, "config.json"), encoding="utf-8") as f:
            propia = json.load(f)
        self.assertNotIn("patronDP", propia.get("bbva", {}))

    def test_releases_y_dps(self):
        dps = self.app.rutas("GET", "/api/dps", {}, {})["dps"]
        rel = [d for d in dps if d["release"] == "2.108.0"]
        self.assertTrue(rel)
        for d in rel:
            self.assertTrue(d["features"] and d["componentes"])
            self.assertFalse(d.get("yaEnProduccion"))
        viejos = [d for d in dps if d["release"] == "2.107.0"]
        self.assertTrue(viejos and all(d["yaEnProduccion"] for d in viejos))
        dd = self.app.rutas("GET", "/api/dp/diff", {"repo": rel[0]["repo"], "cod": rel[0]["cod"]}, {})
        self.assertEqual(len(dd["ficheros"]) - dd["fuera"], rel[0]["nFich"])
        self.assertTrue(all(f["patch"] for f in dd["ficheros"] if f["estado"] != "removed"))

    def test_dp_package_descriptor_y_gsp(self):
        """objetos-gs: solo es componente lo que nombra el package descriptor del DP, y el comparador de .gsp
        separa el ruido (orden, espacios, ids, fechas, versiones) de los cambios reales."""
        full = "equipo-demo/rdr-objetos-gs"
        dps = self.app.rutas("GET", "/api/dps", {}, {})["dps"]
        d = next(x for x in dps if x["repo"] == full and x["release"] == "2.108.0")
        self.assertEqual(d["descriptor"]["ruta"], "package-descriptor.xml")
        self.assertTrue(d["descriptor"]["aplica"])
        dp = self.app.rutas("GET", "/api/dp", {"repo": full, "cod": d["cod"]}, {})
        fuera = {f["ruta"] for f in dp["ficheros"] if f.get("fueraDescriptor")}
        self.assertEqual(fuera, {"objetos/V_RDR_PRUEBAS_LOCAL.sql", "package-descriptor.xml", "build.properties"})
        # build.properties: el número del paquete, frente al de producción.
        pq = dp["paquete"]
        self.assertEqual((pq["clave"], pq["valor"], pq["antes"], pq["cambia"]), ("package.number", "118", "117", True))
        self.assertEqual(d["paquete"]["valor"], "118")
        en_comps = {r for c in dp["componentes"] for r in c["ficheros"]}
        self.assertFalse(en_comps & fuera)
        self.assertIn("gs/CARGA_RDR.gsp", en_comps)  # nombrado sin carpeta ni extensión
        self.assertEqual(dp["fueraOtros"], {})  # ningún otro DP del repo instala la prueba local
        self.assertEqual(d["nFuera"], 2)
        # El pase marca lo que no se instala.
        comps = [c for p in P.propuesta(self.mon, d["features"]) for c in p["componentes"] if c["repo"] == full]
        self.assertTrue(all(not c["fueraDescriptor"] for c in comps))
        # El diagnóstico solo lleva formas y cifras: ni rutas ni valores.
        forma = self.app.rutas("GET", "/api/dp/descriptor", {"repo": full, "cod": d["cod"]}, {})
        self.assertTrue(forma["hay"] and forma["aplica"] and forma["nCasan"] >= 3)
        donde = {e["donde"] for e in forma["etiquetas"]}
        self.assertIn("package/components/component@file", donde)
        txt = json.dumps(forma)
        for prohibido in ("RDR", "objetos/", "2.108.0", "KYTL", "gs/"):
            self.assertNotIn(prohibido, txt)
        # Solo algunas etiquetas (Ajustes): con «process» ya no casan los .sql y el filtro cambia.
        try:
            self.cfg.actualizar({"descriptor": {"etiquetas": "process"}})
            dp2 = self.app.rutas("GET", "/api/dp", {"repo": full, "cod": d["cod"]}, {})
            self.assertIn("objetos/V_RDR_PRUEBAS_LOCAL.sql", {f["ruta"] for f in dp2["ficheros"] if f.get("fueraDescriptor")})
            self.assertFalse(any(r.startswith("objetos/") for c in dp2["componentes"] for r in c["ficheros"]))
        finally:
            self.cfg.actualizar({"descriptor": {"etiquetas": ""}})
        # .gsp: uno con un cambio real entre mucho ruido y otro que solo es ruido.
        g = {x["ruta"]: x for x in self.app.rutas("GET", "/api/dp/gsp", {"repo": full, "cod": d["cod"]}, {})["ficheros"]}
        self.assertEqual(set(g), {"gs/CARGA_RDR.gsp", "gs/PARAMETROS_RDR.gsp"})
        self.assertTrue(g["gs/PARAMETROS_RDR.gsp"]["sinCambiosReales"] and g["gs/PARAMETROS_RDR.gsp"]["brutas"] > 5)
        c = self.app.rutas("GET", "/api/gsp", {"repo": full, "antes": dp["frenteSha"], "despues": dp["sha"], "ruta": "gs/CARGA_RDR.gsp"}, {})
        self.assertEqual(c["real"], 2)
        self.assertEqual([x["txt"].strip() for x in c["anadidas"]], ['paso ESCRIBIR destino="RDR_SALIDA_DIARIA"'])
        self.assertTrue(c["brutas"] > 10 and c["ruido"]["orden"] and c["ruido"]["generado"])
        dd = self.app.rutas("GET", "/api/dp/diff", {"repo": full, "cod": d["cod"]}, {})
        self.assertTrue(all(bool(f.get("gsp")) == f["ruta"].endswith(".gsp") for f in dd["ficheros"]))

    def test_descargar_dps_para_la_web(self):
        """Cada DP se descarga con SOLO lo que usa la web, y nada se sube a ningún GitHub de NFQ."""
        clave = next(k for k, v in self.mon.dps_info.items() if v["repo"].endswith("rdr-objetos-gs") and v.get("release") == "2.108.0")
        info = self.mon.dps_info[clave]
        r = self.app.rutas("POST", "/api/dp/descargar", {}, {"dps": [{"repo": info["repo"], "cod": info["cod"]}]})
        self.assertTrue(r["fichero"].startswith(info["cod"]))
        with open(r["ruta"], encoding="utf-8") as f:
            doc = json.load(f)
        self.assertEqual(doc["formato"], "rdr-coding/web-1")
        g = doc["grupos"][0]
        self.assertEqual(set(g), {"tipo", "titulo", "cod", "repo", "release", "feature", "nombre", "componentes"})
        self.assertEqual((g["tipo"], g["cod"], g["repo"], g["release"]), ("dp", info["cod"], "rdr-objetos-gs", "2.108.0"))
        self.assertTrue(g["componentes"])
        self.assertTrue(all(set(c) == {"nom", "tipo", "subida", "cod", "resp"} and c["cod"] == info["cod"] for c in g["componentes"]))
        texto = json.dumps(doc)
        self.assertNotIn("V_RDR_PRUEBAS_LOCAL", texto)  # no está en el package descriptor: no se instala
        for prohibido in ("objetos/", "src/main/java", "patch", "equipo-demo/", info["sha"][:7]):
            self.assertNotIn(prohibido, texto)
        # Varios a la vez.
        otros = [{"repo": v["repo"], "cod": v["cod"]} for v in list(self.mon.dps_info.values())[:3]]
        r2 = self.app.rutas("POST", "/api/dp/descargar", {}, {"dps": otros})
        with open(r2["ruta"], encoding="utf-8") as f:
            self.assertEqual(len(json.load(f)["grupos"]), len(otros))
        with self.assertRaises(KeyError):
            self.app.rutas("POST", "/api/dp/descargar", {}, {"dps": [{"repo": "x/y", "cod": "DP-KYTL-NO"}]})
        self.assertFalse([p for m, p, h in self.pedidas if "pases-datos" in p or "rd-s-nfq" in p])

    def test_componentes_del_proyecto_por_sus_historias(self):
        """Los commits de las historias del proyecto dan sus componentes; de cada uno, su ÚLTIMO DP (o ninguno)."""
        from mp.sincro import ficheros_reales
        res = self.app.rutas("POST", "/api/proyecto/componentes", {}, {"feature": "CIBRDR-2311", "historias": []})
        self.assertTrue(res["commits"] and res["componentes"])
        for c in res["componentes"]:
            cands = [d for d in self.mon.dps_info.values() if d["repo"] == c["repo"] and d.get("conclusion") in ("success", None)
                     and set(c["ficheros"]) & {f["ruta"] for f in ficheros_reales(d)}]
            ultimo = max(cands, key=lambda d: d.get("fecha") or "")["cod"] if cands else ""
            self.assertEqual(c["cod"], ultimo, c["nom"])
            self.assertEqual(c["dps"][:1], [ultimo] if ultimo else [])
        self.assertEqual(res["sinDp"], sum(1 for c in res["componentes"] if not c["cod"]))
        # Sin DP primero.
        self.assertEqual([bool(c["cod"]) for c in res["componentes"]], sorted(bool(c["cod"]) for c in res["componentes"]))
        r = self.app.rutas("POST", "/api/proyecto/descargar", {}, {"feature": "CIBRDR-2311", "historias": [], "nombre": "Precios", "produccion": True})
        with open(r["ruta"], encoding="utf-8") as f:
            doc = json.load(f)
        g = doc["grupos"][0]
        self.assertEqual((g["tipo"], g["feature"], g["nombre"]), ("proyecto", "CIBRDR-2311", "Precios"))
        self.assertEqual(len(g["componentes"]), len(res["componentes"]))
        self.assertNotIn("ficheros", json.dumps(doc))
        with self.assertRaises(ValueError):
            self.app.rutas("POST", "/api/proyecto/componentes", {}, {"feature": "no vale"})

    def test_navegar_como_github(self):
        repo = "equipo-demo/rdr-javas"
        refs = self.app.rutas("GET", "/api/repo/refs", {"repo": repo}, {})
        self.assertIn("release/2.108.0", [r["nombre"] for r in refs["ramas"]])
        arb = self.app.rutas("GET", "/api/repo/arbol", {"repo": repo, "ref": "release/2.108.0"}, {})
        fichero = next(e["p"] for e in arb["entradas"] if e["t"] == "f" and e["p"].endswith(".java"))
        f = self.app.rutas("GET", "/api/fichero", {"repo": repo, "ref": arb["sha"], "ruta": fichero}, {})
        self.assertTrue(f["texto"].startswith("package "))
        h = self.app.rutas("GET", "/api/repo/historial", {"repo": repo, "ref": "release/2.108.0", "ruta": fichero}, {})
        self.assertTrue(h["commits"])
        prs = self.app.rutas("GET", "/api/repo/prs", {"repo": repo, "estado": "all"}, {})["prs"]
        pr = self.app.rutas("GET", "/api/repo/pr", {"repo": repo, "n": prs[0]["numero"]}, {})
        self.assertTrue(pr["ficheros"] and pr["hilo"])
        cmp_ = self.app.rutas("GET", "/api/repo/comparar", {"repo": repo, "base": "main", "head": "release/2.108.0"}, {})
        self.assertTrue(cmp_["ficheros"])

    def test_tokens_no_llegan_a_la_pagina(self):
        txt = json.dumps(self.app.rutas("GET", "/api/config", {}, {}))
        self.assertNotIn('"token": "demo"', txt)
        self.assertIn('"tokenConfigurado": true', txt)

    def _pedir(self, ruta, cabeceras):
        req = urllib.request.Request("http://127.0.0.1:%d%s" % (self.http.puerto, ruta), headers=cabeceras)
        try:
            with urllib.request.urlopen(req, timeout=5) as r:
                return r.status, r.read()
        except urllib.error.HTTPError as e:
            return e.code, e.read()

    def test_seguridad_http(self):
        host = "127.0.0.1:%d" % self.http.puerto
        self.assertEqual(self._pedir("/api/estado", {"Host": host})[0], 403)  # sin clave
        self.assertEqual(self._pedir("/api/estado", {"Host": host, "X-Monitor-Clave": self.http.clave})[0], 200)
        self.assertEqual(self._pedir("/api/estado", {"Host": "malo.example:80", "X-Monitor-Clave": self.http.clave})[0], 403)
        self.assertEqual(self._pedir("/api/estado", {"Host": host, "X-Monitor-Clave": self.http.clave, "Origin": "https://malo.example"})[0], 403)
        estado, cuerpo = self._pedir("/", {"Host": host})
        self.assertEqual(estado, 200)
        # La clave NO se sirve por HTTP: otro usuario de la misma máquina no puede leerla.
        self.assertNotIn(self.http.clave.encode(), cuerpo)
        for ruta in ("/index.html", "/comun.js", "/app.js"):
            self.assertNotIn(self.http.clave.encode(), self._pedir(ruta, {"Host": host})[1])
        estado, cuerpo = self._pedir("/ping", {"Host": host})
        ping = json.loads(cuerpo)
        self.assertEqual(ping["id"], self.http.huella)
        self.assertNotIn(self.http.clave, cuerpo.decode())
        self.assertEqual(self._pedir("/../mp/config.py", {"Host": host})[0], 404)
        self.assertEqual(self._pedir("/%2e%2e/mp/config.py", {"Host": host})[0], 404)
        # Cuerpo con longitud no válida: se rechaza sin romper el servidor.
        c = http.client.HTTPConnection("127.0.0.1", self.http.puerto, timeout=5)
        c.putrequest("POST", "/api/estado", skip_host=True)
        for k, v in (("Host", host), ("X-Monitor-Clave", self.http.clave), ("Content-Length", "-5")):
            c.putheader(k, v)
        c.endheaders()
        self.assertEqual(c.getresponse().status, 413)
        self.assertEqual(self._pedir("/api/estado", {"Host": host, "X-Monitor-Clave": self.http.clave})[0], 200)

    def test_sesion_guardada_para_otra_ventana(self):
        """La clave se guarda en la carpeta de datos de la persona y el motor se reconoce por su huella."""
        sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
        import monitor
        self.http.guardar_sesion()
        s = json.loads((self.cfg.dir / "sesion.json").read_text(encoding="utf-8"))
        self.assertEqual((s["puerto"], s["clave"]), (self.http.puerto, self.http.clave))
        self.assertEqual(monitor._mi_motor(self.cfg), (self.http.puerto, self.http.clave))
        # Otro motor en ese puerto (otra clave): no es el nuestro.
        (self.cfg.dir / "sesion.json").write_text(json.dumps({"puerto": self.http.puerto, "clave": "otra"}), encoding="utf-8")
        self.assertIsNone(monitor._mi_motor(self.cfg))
        self.http.guardar_sesion()

    def test_token_solo_a_la_api_de_github_bbva(self):
        """El token no viaja a otra dirección (aunque llegue en los datos) ni en una redirección a otro servidor."""
        from mp.ghe import Cliente, ErrorGHE, RedireccionSegura
        cfg = self.cfg.get()
        cli = Cliente(cfg["bbva"]["api"], "demo")
        puerto = int(cfg["bbva"]["api"].rsplit(":", 1)[1])
        antes = len(self.pedidas)
        try:
            cli.get("http://localhost:%d/user" % puerto, etag=False)  # otro origen (localhost frente a 127.0.0.1)
        except ErrorGHE:
            pass
        self.assertTrue(self.pedidas[antes:])
        self.assertFalse([h for m, p, h in self.pedidas[antes:] if any(k.lower() == "authorization" for k in h)])
        cli.get("user", etag=False)  # a su API, sí
        self.assertTrue(any(k.lower() == "authorization" for k in self.pedidas[-1][2]))
        # Redirección a otro servidor: se quitan Authorization y Cookie.
        req = urllib.request.Request("https://api.bbva.ghe.com/x", headers={"Authorization": "Bearer t", "Cookie": "s=1"})
        nueva = RedireccionSegura().redirect_request(req, None, 302, "Found", {}, "https://almacen.example/log")
        self.assertFalse(nueva.has_header("Authorization") or nueva.has_header("Cookie"))
        misma = RedireccionSegura().redirect_request(req, None, 302, "Found", {}, "https://api.bbva.ghe.com/y")
        self.assertTrue(misma.has_header("Authorization"))
        # Credenciales nunca en claro fuera de la máquina.
        with self.assertRaises(ErrorGHE):
            Cliente("http://api.bbva.ghe.com", "token-secreto")
        from mp.jira import ClienteJira
        with self.assertRaises(ErrorGHE):
            ClienteJira("http://jira.example", ("token", "t"))

    def test_copilot_con_permisos_cerrados(self):
        """Copilot no puede ejecutar comandos aunque la configuración (antigua) lo pida, y solo trabaja con GitHub BBVA."""
        from mp.asistente import Asistente
        a = Asistente(self.cfg, self.mon, self.app.ses)
        a._lanzador = lambda: (["copilot"], "", "")
        cop = dict(self.cfg.get()["copilot"])
        try:
            self.cfg.actualizar({"copilot": {"permitirComandos": True, "opciones": "--allow-all-tools --allow-tool shell",
                                             "modelo": "gpt; rm -rf /", "entorno": "HTTPS_PROXY=http://proxy:8080\nNODE_OPTIONS=--require malo.js\nPATH=C:\\malo"}})
            for modo in ("consultar", "modificar"):
                args = a._argumentos({"modo": modo, "_ctxdir": Path(self.dir)}, "hola")
                self.assertNotIn("--allow-all-tools", args)
                self.assertNotIn("shell", [args[i + 1] for i, x in enumerate(args) if x == "--allow-tool"])
                self.assertNotIn("--model", args)
            self.assertEqual(args[args.index("--deny-tool") + 1], "shell(git push)")
            env = a._env()
            self.assertEqual(env.get("HTTPS_PROXY"), "http://proxy:8080")
            self.assertNotEqual(env.get("NODE_OPTIONS"), "--require malo.js")
            self.assertNotEqual(env.get("PATH"), "C:\\malo")
            host = self.cfg.get()["bbva"]["host"]
            self.assertEqual(a._url("equipo-demo/rdr-javas"), "https://%s/equipo-demo/rdr-javas.git" % host)
            for malo in ("../otro", "a/b/c", "x;y/z", ""):
                with self.assertRaises(ValueError):
                    a._url(malo)
            with self.assertRaises(ValueError):  # la app no instala software
                a.instalar()
        finally:
            self.cfg.actualizar({"copilot": cop})




if __name__ == "__main__":
    unittest.main()
