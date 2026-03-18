# Dronavi

ドローンパイロット向けの「飛行安全確認 兼 旅程プランナー」です。  
Django 5.x をベースに、Leaflet 地図表示、Google Directions API 連携、DID 地区判定の雛形を含みます。

## 現在できること

- 旅行プランと経由地を保存する Django モデル
- Leaflet + OpenStreetMap による地図表示
- Google Maps Directions API を使ったルート検索
- 取得したルートの地図上への線描画
- GeoJSON ベースの DID 地区判定 API
- TypeScript ベースのフロント実装

## 技術スタック

- Python 3.10
- Django 5.2
- SQLite
- Leaflet.js
- TypeScript

## セットアップ

### 1. Google Maps API キー

`.env` に API キーを設定します。

```env
GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here
```

必要な API は `Directions API (Legacy)` です。  
詳細は [SETUP_GOOGLE_MAPS_KEY.md](./SETUP_GOOGLE_MAPS_KEY.md) を参照してください。

### 2. TypeScript ビルド

```powershell
npm install
.\build_frontend.bat
```

編集しながら自動ビルドする場合:

```powershell
.\watch_frontend.bat
```

### 3. Django 起動

```powershell
python manage.py migrate
.\run_dronavi.bat
```

起動後は `http://127.0.0.1:8000/` を開きます。

## よく使うコマンド

```powershell
python manage.py check
python manage.py migrate
.\build_frontend.bat
.\run_dronavi.bat
```

## ディレクトリ概要

- `planner/models.py`: 旅行プランと経由地モデル
- `planner/views.py`: 画面表示と API エンドポイント
- `planner/services.py`: DID 判定と Directions API 連携
- `planner/templates/planner/map.html`: 地図画面
- `static/planner/ts/map.ts`: TypeScript UI ソース
- `static/planner/js/map.js`: ビルド済みブラウザ用 JS

## 今後の拡張候補

- PostGIS による空間判定の本格実装
- Google Places API の地点補完
- 旅程プラン作成フォームと保存 UI
- DID 判定結果の地図オーバーレイ表示
