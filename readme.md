# 🧩 OpenAPI Extractor

> CLI tool untuk mengekstrak sebagian dari spesifikasi **Swagger 2.0** atau **OpenAPI** (versi 3.x)  
> berdasarkan **Tag** atau **Operation ID**, lalu menyimpannya sebagai file YAML yang ringkas.

Tool ini berguna jika kamu ingin memecah satu file OpenAPI besar menjadi beberapa bagian kecil —  
misalnya hanya endpoint tertentu seperti `authentication`, atau hanya satu operasi `loginUsingPOST`.

---

## 🚀 Fitur Utama

- ✅ Mendukung input **Swagger 2.0** dan otomatis dikonversi ke **OpenAPI 3.x**
- ✅ Ekstraksi berdasarkan:
  - **Tag** (`--tag <tagName>`)
  - **Operation ID** (`--operation-id <operationId>`)
- ✅ Menyertakan hanya *schemas* dan *requestBodies* yang benar-benar digunakan
- ✅ Output dalam format **YAML**
- ✅ Menangani `$ref` kompleks dan karakter tidak valid (mis. `«object»`)

---

## 📦 Instalasi

Pastikan kamu sudah memiliki **Node.js ≥ 18** dan **Yarn** atau **npm**.

```bash
git clone https://github.com/yourusername/openapi-extractor.git
cd openapi-extractor
yarn install
```

---

## 🧠 Cara Penggunaan

### 1️⃣ Ekstrak berdasarkan Tag

```bash
yarn start --input example/swagger.json --tag authentication-controller
```

Hasilnya akan membuat file:
```
output-authentication-controller.yaml
```

---

### 2️⃣ Ekstrak berdasarkan Operation ID

```bash
yarn start --input example/swagger.json --operation-id loginUsingPOST
```

Hasilnya akan membuat file:
```
output-loginUsingPOST.yaml
```

---

### 3️⃣ Opsi Tambahan

| Opsi | Alias | Deskripsi | Default |
|------|--------|------------|----------|
| `--input` | `-i` | Path ke file Swagger/OpenAPI (format JSON) | *Wajib* |
| `--tag` | `-t` | Filter berdasarkan Tag | - |
| `--operation-id` | `-o` | Filter berdasarkan Operation ID | - |
| `--target-version` | `-v` | Versi output OpenAPI (`3.0.3` atau `3.1.0`) | `3.0.3` |

> ❗ Hanya salah satu antara `--tag` atau `--operation-id` yang boleh digunakan.

---

## 📂 Struktur Proyek

```
openapi-extractor/
├── example/
│   └── swagger.json          # Contoh file input
├── src/
│   ├── index.ts              # Entry point CLI
│   ├── extractByTag.ts       # Filter berdasarkan tag
│   ├── extractByOperationId.ts # Filter berdasarkan operationId
│   └── utils.ts              # Helper recursive schema collector
├── package.json
└── README.md
```

---

## 🛠️ Contoh Output

Input (`swagger.json`):

```json
{
  "paths": {
    "/login": {
      "post": {
        "tags": ["authentication-controller"],
        "operationId": "loginUsingPOST",
        "responses": { "200": { "description": "OK" } }
      }
    }
  }
}
```

Command:
```bash
yarn start -i example/swagger.json -o loginUsingPOST
```

Output (`output-loginUsingPOST.yaml`):

```yaml
openapi: 3.0.3
paths:
  /login:
    post:
      tags:
        - authentication-controller
      operationId: loginUsingPOST
      responses:
        "200":
          description: OK
components: {}
tags:
  - name: authentication-controller
```

---

## 🧹 Sanitasi Otomatis

Beberapa spesifikasi Swagger menggunakan karakter aneh pada `$ref` seperti:

```
#/definitions/Class«object»
```

Tool ini otomatis menggantinya menjadi aman:

```
#/definitions/Class_object
```

---

## ⚖️ Lisensi

MIT © 2025 — Created by Dian Ramdhani Lubis

---

## 💡 Tips

- Jika Swagger besar dan banyak referensi silang, kamu bisa debug dulu hasil konversinya:
  ```bash
  yarn start --input example/swagger.json --tag user-controller --target-version 3.1.0
  ```
- Output YAML bisa langsung dibuka di [Swagger Editor](https://editor.swagger.io/) untuk verifikasi hasilnya.