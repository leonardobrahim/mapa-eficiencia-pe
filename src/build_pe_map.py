import json
import math
from pathlib import Path

import requests

BASE_DIR = Path(__file__).resolve().parent.parent
OUTPUT_PATH = BASE_DIR / "web" / "src" / "data" / "pe_map_paths.json"

IBGE_MALHA_PE_URL = (
    "https://servicodados.ibge.gov.br/api/v3/malhas/estados/26"
    "?formato=application/vnd.geo+json&qualidade=intermediaria&intrarregiao=municipio"
)
COD_FERNANDO_DE_NORONHA = "2605459"
VIEWBOX_WIDTH = 960.0
PADDING = 16.0


def extrair_aneis(geometria: dict) -> list[list[list[float]]]:
    tipo = geometria["type"]
    coords = geometria["coordinates"]
    if tipo == "Polygon":
        return coords
    if tipo == "MultiPolygon":
        aneis = []
        for poligono in coords:
            aneis.extend(poligono)
        return aneis
    return []


def main() -> None:
    resp = requests.get(
        IBGE_MALHA_PE_URL,
        headers={"User-Agent": "mapa-eficiencia-pe/1.0"},
        timeout=30,
    )
    resp.raise_for_status()
    geojson = resp.json()

    # Exclui Fernando de Noronha (350 km no oceano e sem DCA municipal) da caixa principal
    # para preservar a escala legivel dos 184 municipios continentais de Pernambuco.
    features = [
        f
        for f in geojson["features"]
        if str(f["properties"]["codarea"]).zfill(7) != COD_FERNANDO_DE_NORONHA
    ]

    lons = []
    lats = []
    for feat in features:
        for anel in extrair_aneis(feat["geometry"]):
            for lon, lat in anel:
                lons.append(lon)
                lats.append(lat)

    min_lon, max_lon = min(lons), max(lons)
    min_lat, max_lat = min(lats), max(lats)

    # Aplica fator cos(latitude media) para manter proporcao geografica real na projecao equiretangular.
    cos_lat = math.cos(math.radians((min_lat + max_lat) / 2.0))
    span_x = (max_lon - min_lon) * cos_lat
    span_y = max_lat - min_lat

    usable_width = VIEWBOX_WIDTH - 2 * PADDING
    scale = usable_width / span_x
    viewbox_height = round(span_y * scale + 2 * PADDING, 1)

    def projetar(lon: float, lat: float) -> tuple[float, float]:
        x = PADDING + (lon - min_lon) * cos_lat * scale
        y = PADDING + (max_lat - lat) * scale
        return round(x, 1), round(y, 1)

    municipios = []
    for feat in features:
        cod_ibge = str(feat["properties"]["codarea"]).zfill(7)
        aneis = extrair_aneis(feat["geometry"])
        partes_path = []
        xs_all = []
        ys_all = []

        for anel in aneis:
            pontos = [projetar(lon, lat) for lon, lat in anel]
            if not pontos:
                continue
            for px, py in pontos:
                xs_all.append(px)
                ys_all.append(py)
            comandos = [f"M{pontos[0][0]},{pontos[0][1]}"]
            comandos.extend(f"L{px},{py}" for px, py in pontos[1:])
            comandos.append("Z")
            partes_path.append("".join(comandos))

        cx = round((min(xs_all) + max(xs_all)) / 2.0, 1) if xs_all else 0.0
        cy = round((min(ys_all) + max(ys_all)) / 2.0, 1) if ys_all else 0.0

        municipios.append(
            {
                "cod_ibge": cod_ibge,
                "cx": cx,
                "cy": cy,
                "d": "".join(partes_path),
            }
        )

    municipios.sort(key=lambda item: item["cod_ibge"])
    payload = {
        "source": "IBGE Malhas Territoriais v3 (PE, qualidade intermediaria)",
        "width": VIEWBOX_WIDTH,
        "height": viewbox_height,
        "municipios": municipios,
    }

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    with OUTPUT_PATH.open("w", encoding="utf-8") as fp:
        json.dump(payload, fp, ensure_ascii=False, separators=(",", ":"))

    tamanho_kb = OUTPUT_PATH.stat().st_size / 1024
    print(
        f"Malha SVG salva em {OUTPUT_PATH} "
        f"({len(municipios)} municipios, viewBox 0 0 {VIEWBOX_WIDTH} {viewbox_height}, {tamanho_kb:.1f} KB)"
    )


if __name__ == "__main__":
    main()
