import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";

const h = React.createElement;

const emptyForm = {
  name: "",
  brand: "",
  category: "Audio",
  price: "",
  rating: "4.5",
  stock: "",
  image: "",
  description: "",
  specs: "",
};

const categories = ["All", "Audio", "Wearables", "Drones", "Accessories", "Gaming", "Smart Home"];

function App() {
  const [gadgets, setGadgets] = useState([]);
  const [user, setUser] = useState(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const loadGadgets = async () => {
    setLoading(true);
    const params = new URLSearchParams({ search, category });
    const response = await fetch(`/api/gadgets?${params.toString()}`);
    const data = await response.json();
    setGadgets(data.gadgets || []);
    setLoading(false);
  };

  const loadUser = async () => {
    const response = await fetch("/api/auth/me");
    if (response.ok) {
      const data = await response.json();
      setUser(data.user);
    }
  };

  useEffect(() => {
    loadUser();
  }, []);

  useEffect(() => {
    loadGadgets();
  }, [search, category]);

  const stats = useMemo(() => {
    const totalStock = gadgets.reduce((sum, gadget) => sum + Number(gadget.stock || 0), 0);
    const averageRating = gadgets.length
      ? (gadgets.reduce((sum, gadget) => sum + Number(gadget.rating || 0), 0) / gadgets.length).toFixed(1)
      : "0.0";
    const totalValue = gadgets.reduce(
      (sum, gadget) => sum + Number(gadget.price || 0) * Number(gadget.stock || 0),
      0,
    );

    return {
      listed: gadgets.length,
      totalStock,
      averageRating,
      totalValue,
    };
  }, [gadgets]);

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setMessage("Signed out");
  };

  return h(
    "div",
    { className: "app-shell" },
    h(Header, { user, logout }),
    h(
      "main",
      { className: "layout" },
      h(
        "aside",
        { className: "sidebar" },
        h(AuthPanel, { user, setUser, setMessage }),
        h(GadgetForm, { user, onCreated: loadGadgets, setMessage }),
      ),
      h(
        "section",
        null,
        message ? h("div", { className: "notice success" }, message) : null,
        h(StatsGrid, { stats }),
        h(
          "div",
          { className: "search-row" },
          h("input", {
            value: search,
            onChange: (event) => setSearch(event.target.value),
            placeholder: "Search gadgets, brands, or features",
          }),
          h(
            "select",
            { value: category, onChange: (event) => setCategory(event.target.value) },
            categories.map((item) => h("option", { key: item, value: item }, item)),
          ),
        ),
        h(GadgetCatalog, { gadgets, loading, user, refresh: loadGadgets, setMessage }),
      ),
    ),
  );
}

function Header({ user, logout }) {
  return h(
    "header",
    { className: "topbar" },
    h(
      "div",
      { className: "brand" },
      h("span", { className: "brand-mark" }, "GH"),
      h("div", null, h("div", { className: "brand-title" }, "GadgetHub"), h("div", { className: "brand-subtitle" }, "Node + React + MongoDB")),
    ),
    h(
      "div",
      { className: "top-actions" },
      user ? h("span", { className: "muted" }, `Signed in as ${user.username}`) : h("span", { className: "muted" }, "Browse the catalog"),
      user ? h("button", { className: "secondary", onClick: logout }, "Sign out") : null,
    ),
  );
}

function StatsGrid({ stats }) {
  const items = [
    ["Listed", stats.listed],
    ["In stock", stats.totalStock],
    ["Avg rating", stats.averageRating],
    ["Inventory", `$${stats.totalValue.toLocaleString()}`],
  ];

  return h(
    "div",
    { className: "stats-grid" },
    items.map(([label, value]) =>
      h("div", { className: "stat", key: label }, h("span", { className: "muted" }, label), h("strong", null, value)),
    ),
  );
}

function AuthPanel({ user, setUser, setMessage }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setError("");

    const response = await fetch(`/api/auth/${mode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await response.json();

    if (!response.ok) {
      setError(data.message || "Something went wrong");
      return;
    }

    if (mode === "register") {
      setMode("login");
      setMessage("Account created. You can sign in now.");
      return;
    }

    setUser(data.user);
    setMessage("Signed in");
  };

  if (user) {
    return h(
      "div",
      { className: "panel" },
      h("h2", { className: "section-title" }, "Account"),
      h("p", { className: "muted" }, `${user.username} can add and manage gadgets.`),
    );
  }

  return h(
    "form",
    { className: "panel auth-card", onSubmit: submit },
    h("h2", { className: "section-title" }, mode === "login" ? "Sign in" : "Create account"),
    error ? h("div", { className: "notice error" }, error) : null,
    h("input", {
      value: form.username,
      onChange: (event) => setForm({ ...form, username: event.target.value }),
      placeholder: "Username",
      required: true,
    }),
    h("input", {
      value: form.password,
      onChange: (event) => setForm({ ...form, password: event.target.value }),
      placeholder: "Password",
      type: "password",
      required: true,
    }),
    h("button", { className: "primary", type: "submit" }, mode === "login" ? "Sign in" : "Register"),
    h(
      "button",
      {
        className: "auth-switch",
        type: "button",
        onClick: () => setMode(mode === "login" ? "register" : "login"),
      },
      mode === "login" ? "Create a new account" : "Back to sign in",
    ),
  );
}

function GadgetForm({ user, onCreated, setMessage }) {
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  const update = (key, value) => setForm({ ...form, [key]: value });

  const submit = async (event) => {
    event.preventDefault();
    setError("");

    const response = await fetch("/api/gadgets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        price: Number(form.price),
        rating: Number(form.rating),
        stock: Number(form.stock),
      }),
    });
    const data = await response.json();

    if (!response.ok) {
      setError(data.message || "Could not add gadget");
      return;
    }

    setForm(emptyForm);
    setMessage(`${data.gadget.name} added`);
    onCreated();
  };

  return h(
    "form",
    { className: "panel field-stack", onSubmit: submit },
    h("h2", { className: "section-title" }, "Add gadget"),
    !user ? h("div", { className: "notice error" }, "Sign in to add gadgets.") : null,
    error ? h("div", { className: "notice error" }, error) : null,
    h("input", { value: form.name, onChange: (event) => update("name", event.target.value), placeholder: "Name", required: true, disabled: !user }),
    h("input", { value: form.brand, onChange: (event) => update("brand", event.target.value), placeholder: "Brand", required: true, disabled: !user }),
    h(
      "select",
      { value: form.category, onChange: (event) => update("category", event.target.value), disabled: !user },
      categories.filter((item) => item !== "All").map((item) => h("option", { key: item, value: item }, item)),
    ),
    h("input", { value: form.price, onChange: (event) => update("price", event.target.value), placeholder: "Price", type: "number", min: "0", required: true, disabled: !user }),
    h("input", { value: form.stock, onChange: (event) => update("stock", event.target.value), placeholder: "Stock", type: "number", min: "0", required: true, disabled: !user }),
    h("input", { value: form.rating, onChange: (event) => update("rating", event.target.value), placeholder: "Rating", type: "number", min: "0", max: "5", step: "0.1", disabled: !user }),
    h("input", { value: form.image, onChange: (event) => update("image", event.target.value), placeholder: "Image URL", disabled: !user }),
    h("textarea", { value: form.description, onChange: (event) => update("description", event.target.value), placeholder: "Description", required: true, disabled: !user }),
    h("input", { value: form.specs, onChange: (event) => update("specs", event.target.value), placeholder: "Specs separated by commas", disabled: !user }),
    h("button", { className: "primary", disabled: !user, type: "submit" }, "Add gadget"),
  );
}

function GadgetCatalog({ gadgets, loading, user, refresh, setMessage }) {
  if (loading) {
    return h("div", { className: "empty" }, "Loading gadgets...");
  }

  if (!gadgets.length) {
    return h("div", { className: "empty" }, "No gadgets found.");
  }

  return h(
    "div",
    { className: "catalog" },
    gadgets.map((gadget) =>
      h(GadgetCard, {
        gadget,
        key: gadget._id,
        user,
        refresh,
        setMessage,
      }),
    ),
  );
}

function GadgetCard({ gadget, user, refresh, setMessage }) {
  const fallbackImage =
    "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80";
  const userId = user?._id || user?.id;
  const canDelete = user && (user.role === "admin" || gadget.author?._id === userId);

  const remove = async () => {
    const response = await fetch(`/api/gadgets/${gadget._id}`, { method: "DELETE" });
    if (response.ok) {
      setMessage(`${gadget.name} removed`);
      refresh();
    }
  };

  return h(
    "article",
    { className: "gadget-card" },
    h("img", { alt: gadget.name, src: gadget.image || fallbackImage }),
    h(
      "div",
      { className: "gadget-body" },
      h(
        "div",
        { className: "card-head" },
        h("div", null, h("h3", null, gadget.name), h("div", { className: "muted" }, `${gadget.brand} / ${gadget.category}`)),
        h("div", { className: "price" }, `$${Number(gadget.price || 0).toLocaleString()}`),
      ),
      h("p", { className: "description" }, gadget.description),
      h(
        "div",
        { className: "chip-row" },
        (gadget.specs || []).slice(0, 4).map((spec) => h("span", { className: "chip", key: spec }, spec)),
      ),
      h(
        "div",
        { className: "meta-row" },
        h("span", null, `Rating ${Number(gadget.rating || 0).toFixed(1)}`),
        h("span", null, `${gadget.stock || 0} in stock`),
      ),
      canDelete ? h("button", { className: "danger", onClick: remove }, "Remove") : null,
    ),
  );
}

createRoot(document.getElementById("root")).render(h(App));
