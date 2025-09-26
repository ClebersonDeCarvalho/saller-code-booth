// import "dotenv/config"; 
import express from "express";
import fetch from "node-fetch";

const app = express();
app.use(express.json());

const SHOP = process.env.SHOP;
const ADMIN_API_TOKEN = process.env.SHOPIFY_ADMIN_TOKEN;

app.post("/add-code", async (req, res) => {
  const { id, code, url } = req.body;

  if (!id || !code || !url) {
    return res.status(400).json({ error: "Envie 'id', 'code' e 'url'" });
  }

  try {
    // 1. Buscar o metafield atual
    const query = `
      query {
        shop {
          metafield(namespace: "custom", key: "seller_codes") {
            id
            value
          }
        }
      }
    `;

    let response = await fetch(`https://${SHOP}/admin/api/2025-01/graphql.json`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Access-Token": ADMIN_API_TOKEN,
      },
      body: JSON.stringify({ query }),
    });
    
    const data = await response.json();
console.log(JSON.stringify(data, null, 2)); // loga tudo no terminal

if (data.errors) {
  return res.status(500).json({ error: data.errors });
}

let metafield = data.data?.shop?.metafield;

    let list = metafield?.value ? JSON.parse(metafield.value) : [];

    // 2. Adicionar novo vendedor
    list.push({ id, code, url });

    // 3. Atualizar o metafield
    const mutation = `
        mutation metafieldsSet($metafields: [MetafieldsSetInput!]!) {
        metafieldsSet(metafields: $metafields) {
            metafields {
            id
            namespace
            key
            type
            value
            }
            userErrors {
            field
            message
            }
        }
        }
    `;

    response = await fetch(`https://${SHOP}/admin/api/2025-01/graphql.json`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Access-Token": ADMIN_API_TOKEN,
      },
      body: JSON.stringify({
        query: mutation,
        variables: {
          metafields: {
            ownerId: "gid://shopify/Shop/71940145204",
            namespace: "custom",
            key: "seller_codes",
            type: "json",
            value: JSON.stringify(list),
          },
        },
      }),
    });
    const result = await response.json();

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// app.listen(3000, () => console.log("Rodando em http://localhost:3000"));
const PORT = process.env.PORT || 3000; // fallback pra rodar local
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Rodando na porta ${PORT}`);
});