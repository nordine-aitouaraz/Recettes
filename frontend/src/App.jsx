import { useEffect, useMemo, useState } from "react";
import axios from "axios";

const apiBaseURL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:4000/api";

const api = axios.create({
  baseURL: apiBaseURL,
});

const emptyRecipe = {
  title: "",
  description: "",
  ingredients: [{ nom: "", quantite: "" }],
  etapes: [""],
  prepTimeMinutes: 20,
};

function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({
    username: "",
    email: "",
    password: "",
  });
  const [recipes, setRecipes] = useState([]);
  const [loadingRecipes, setLoadingRecipes] = useState(false);
  const [selectedRecipe, setSelectedRecipe] = useState(null);
  const [comments, setComments] = useState([]);
  const [recipeForm, setRecipeForm] = useState(emptyRecipe);
  const [ingredientError, setIngredientError] = useState("");
  const [commentText, setCommentText] = useState("");
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState("");
  const [currentUser, setCurrentUser] = useState(null);

  const authHeaders = useMemo(
    () => (token ? { Authorization: `Bearer ${token}` } : {}),
    [token],
  );

  const resetInvalidSession = () => {
    setToken("");
    setCurrentUser(null);
    localStorage.removeItem("token");
    setMessage("Session expiree, reconnecte-toi.");
  };

  const loadRecipes = async () => {
    setLoadingRecipes(true);
    try {
      const response = await api.get("/recipes?limit=50");
      setRecipes(response.data.data || []);
    } catch (error) {
      setMessage(error.response?.data?.message || "Erreur chargement recettes");
    } finally {
      setLoadingRecipes(false);
    }
  };

  const loadComments = async (recipeId) => {
    try {
      const response = await api.get(`/recipes/${recipeId}/comments`);
      setComments(response.data.data || []);
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Erreur chargement commentaires",
      );
    }
  };

  useEffect(() => {
    loadRecipes();
  }, []);

  useEffect(() => {
    const verifySession = async () => {
      if (!token) {
        return;
      }

      try {
        const response = await api.get("/auth/me", { headers: authHeaders });
        setCurrentUser(response.data?.data || null);
      } catch (error) {
        if (error.response?.status === 401) {
          resetInvalidSession();
        }
      }
    };

    verifySession();
  }, [token, authHeaders]);

  useEffect(() => {
    if (selectedRecipe?._id) {
      loadComments(selectedRecipe._id);
    }
  }, [selectedRecipe]);

  const handleAuth = async (event) => {
    event.preventDefault();
    try {
      const endpoint =
        authMode === "register" ? "/auth/register" : "/auth/login";
      const payload =
        authMode === "register"
          ? authForm
          : { email: authForm.email, password: authForm.password };

      const response = await api.post(endpoint, payload);
      const receivedToken = response.data.data.token;
      setToken(receivedToken);
      setCurrentUser(response.data?.data?.user || null);
      localStorage.setItem("token", receivedToken);
      setMessage(authMode === "register" ? "Compte cree" : "Connexion reussie");
    } catch (error) {
      setMessage(error.response?.data?.message || "Erreur authentification");
    }
  };

  const createRecipe = async (event) => {
    event.preventDefault();
    try {
      setIngredientError("");

      if (recipeForm.title.trim().length < 3) {
        setMessage("Le titre doit contenir au moins 3 caracteres.");
        return;
      }

      if (recipeForm.description.trim().length < 10) {
        setMessage("La description doit contenir au moins 10 caracteres.");
        return;
      }

      if (Number(recipeForm.prepTimeMinutes) < 1) {
        setMessage("Le temps de preparation doit etre superieur ou egal a 1.");
        return;
      }

      const normalizedIngredients = recipeForm.ingredients
        .map((item) => ({
          nom: (item.nom || "").trim(),
          quantite: (item.quantite || "").trim(),
        }))
        .filter((item) => item.nom || item.quantite);

      if (!normalizedIngredients.length || !normalizedIngredients[0].nom) {
        setIngredientError("Ajoutez au moins un ingrédient.");
        return;
      }

      if (normalizedIngredients.some((item) => !item.nom)) {
        setIngredientError("Ajoutez au moins un ingrédient.");
        return;
      }

      const normalizedEtapes = recipeForm.etapes
        .map((e) => e.trim())
        .filter(Boolean);

      if (!normalizedEtapes.length) {
        setMessage("Ajoutez au moins une etape.");
        return;
      }

      const payload = {
        title: recipeForm.title,
        description: recipeForm.description,
        prepTimeMinutes: Number(recipeForm.prepTimeMinutes),
        cookTimeMinutes: 0,
        servings: 2,
        difficulty: "easy",
        category: "general",
        tags: [],
        ingredients: normalizedIngredients,
        etapes: normalizedEtapes,
      };

      await api.post("/recipes", payload, { headers: authHeaders });
      setRecipeForm(emptyRecipe);
      setMessage("Recette creee");
      loadRecipes();
    } catch (error) {
      if (error.response?.status === 401) {
        resetInvalidSession();
        return;
      }
      setMessage(error.response?.data?.message || "Erreur creation recette");
    }
  };

  const createComment = async (event) => {
    event.preventDefault();
    if (!selectedRecipe?._id) {
      return;
    }

    try {
      await api.post(
        `/recipes/${selectedRecipe._id}/comments`,
        { content: commentText, rating: Number(rating) },
        { headers: authHeaders },
      );
      setCommentText("");
      setRating(5);
      loadComments(selectedRecipe._id);
      setMessage("Commentaire ajoute");
    } catch (error) {
      if (error.response?.status === 401) {
        resetInvalidSession();
        return;
      }
      setMessage(error.response?.data?.message || "Erreur ajout commentaire");
    }
  };

  const logout = () => {
    setToken("");
    setCurrentUser(null);
    localStorage.removeItem("token");
    setMessage("Deconnexion");
  };

  const updateIngredient = (index, key, value) => {
    setRecipeForm((prev) => ({
      ...prev,
      ingredients: prev.ingredients.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [key]: value } : item,
      ),
    }));
  };

  const addIngredientLine = () => {
    setRecipeForm((prev) => ({
      ...prev,
      ingredients: [...prev.ingredients, { nom: "", quantite: "" }],
    }));
  };

  const removeIngredientLine = (index) => {
    setRecipeForm((prev) => ({
      ...prev,
      ingredients: prev.ingredients.filter(
        (_, itemIndex) => itemIndex !== index,
      ),
    }));
  };

  const updateEtape = (index, value) => {
    setRecipeForm((prev) => ({
      ...prev,
      etapes: prev.etapes.map((etape, i) => (i === index ? value : etape)),
    }));
  };

  const addEtapeLine = () => {
    setRecipeForm((prev) => ({
      ...prev,
      etapes: [...prev.etapes, ""],
    }));
  };

  const removeEtapeLine = (index) => {
    setRecipeForm((prev) => ({
      ...prev,
      etapes: prev.etapes.filter((_, i) => i !== index),
    }));
  };

  const isRecipeOwner =
    Boolean(currentUser?.id) &&
    Boolean(selectedRecipe?.author?._id) &&
    String(currentUser.id) === String(selectedRecipe.author._id);

  const handleDeleteRecipe = async () => {
    if (!selectedRecipe?._id) {
      return;
    }

    const confirmed = window.confirm(
      "Voulez-vous vraiment supprimer cette recette ? Cette action est irréversible.",
    );

    if (!confirmed) {
      return;
    }

    try {
      await api.delete(`/recipes/${selectedRecipe._id}`, { headers: authHeaders });
    } catch (error) {
      if (error.response?.status === 401) {
        resetInvalidSession();
        return;
      }

      setMessage(error.response?.data?.message || "Erreur suppression recette");
      return;
    }

    setSelectedRecipe(null);
    setComments([]);
    setMessage("Recette supprimee");
    await loadRecipes();
    window.location.hash = "#recipes";
  };

  const recipeTotalTime = (recipe) =>
    Number(recipe.prepTimeMinutes || 0) + Number(recipe.cookTimeMinutes || 0);

  const formatDate = (value) => {
    if (!value) {
      return "-";
    }

    return new Date(value).toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  return (
    <div className="app-shell">
      <nav className="navbar">
        <div className="container navbar-inner">
          <strong className="brand">Cahier de Recettes</strong>
          <button
            type="button"
            className="menu-toggle"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Ouvrir le menu"
          >
            ☰
          </button>
          <div className={`nav-links ${menuOpen ? "open" : ""}`}>
            <a href="#hero">Accueil</a>
            <a href="#recipes">Recettes</a>
            <a href="#detail">Detail</a>
          </div>
        </div>
      </nav>

      <header id="hero" className="hero-section">
        <div className="container hero-inner">
          <div className="hero-copy">
            <h1>Cahier de Recettes</h1>
            <p className="hero-subtitle">
              Cree, organise et partage tes meilleures recettes avec clarte.
            </p>
          </div>
          <a className="btn btn-primary hero-cta" href="#recipe-form">
            Publier une recette
          </a>
        </div>
      </header>

      <main className="container page-content">
        {message && <div className="notice">{message}</div>}

        <section className="top-panels">
          <article className="card panel">
            <h3>{token ? "Session active" : "Connexion"}</h3>
            {!token ? (
              <form onSubmit={handleAuth} className="form-stack compact">
                {authMode === "register" && (
                  <label className="field-block">
                    <span className="field-label">Nom utilisateur</span>
                    <input
                      placeholder="Nom utilisateur"
                      value={authForm.username}
                      onChange={(event) =>
                        setAuthForm((prev) => ({
                          ...prev,
                          username: event.target.value,
                        }))
                      }
                      required
                    />
                  </label>
                )}
                <label className="field-block">
                  <span className="field-label">Email</span>
                  <input
                    type="email"
                    placeholder="Email"
                    value={authForm.email}
                    onChange={(event) =>
                      setAuthForm((prev) => ({
                        ...prev,
                        email: event.target.value,
                      }))
                    }
                    required
                  />
                </label>
                <label className="field-block">
                  <span className="field-label">Mot de passe</span>
                  <input
                    type="password"
                    placeholder="Mot de passe"
                    value={authForm.password}
                    onChange={(event) =>
                      setAuthForm((prev) => ({
                        ...prev,
                        password: event.target.value,
                      }))
                    }
                    required
                  />
                </label>
                <div className="button-row">
                  <button className="btn btn-primary" type="submit">
                    {authMode === "register"
                      ? "Creer un compte"
                      : "Se connecter"}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() =>
                      setAuthMode((prev) =>
                        prev === "login" ? "register" : "login",
                      )
                    }
                  >
                    {authMode === "login"
                      ? "Mode inscription"
                      : "Mode connexion"}
                  </button>
                </div>
              </form>
            ) : (
              <div className="session-box">
                <p>Connexion valide. Tu peux publier des recettes.</p>
                <button
                  onClick={logout}
                  className="btn btn-danger"
                  type="button"
                >
                  Se deconnecter
                </button>
              </div>
            )}
          </article>

          <article id="recipe-form" className="card panel">
            <h3>Ajouter une recette</h3>
            <form onSubmit={createRecipe} className="recipe-form">
              <label className="field-block">
                <span className="field-label">Titre</span>
                <input
                  placeholder="Ex : Tarte tatin de mamie"
                  value={recipeForm.title}
                  onChange={(event) =>
                    setRecipeForm((prev) => ({
                      ...prev,
                      title: event.target.value,
                    }))
                  }
                  required
                />
              </label>

              <label className="field-block">
                <span className="field-label">Description</span>
                <textarea
                  rows={4}
                  placeholder="Decrivez brievement la recette..."
                  value={recipeForm.description}
                  onChange={(event) =>
                    setRecipeForm((prev) => ({
                      ...prev,
                      description: event.target.value,
                    }))
                  }
                  required
                />
              </label>

              <div className="field-block">
                <span className="field-label">Ingrédients</span>
                {recipeForm.ingredients.map((ingredient, index) => (
                  <div
                    key={`ingredient-${index}`}
                    style={{
                      display: "flex",
                      gap: "12px",
                      alignItems: "center",
                    }}
                  >
                    <input
                      style={{ flex: 2 }}
                      type="text"
                      placeholder="Ex : Farine"
                      value={ingredient.nom}
                      onChange={(event) =>
                        updateIngredient(index, "nom", event.target.value)
                      }
                    />
                    <input
                      style={{ flex: 1 }}
                      type="text"
                      placeholder="Ex : 200g"
                      value={ingredient.quantite}
                      onChange={(event) =>
                        updateIngredient(index, "quantite", event.target.value)
                      }
                    />
                    {index > 0 && (
                      <button
                        type="button"
                        onClick={() => removeIngredientLine(index)}
                        aria-label="Supprimer l'ingrédient"
                        style={{
                          color: "var(--color-gray-400)",
                          background: "none",
                          border: "none",
                          fontSize: "18px",
                          cursor: "pointer",
                          padding: 0,
                        }}
                        onMouseEnter={(event) => {
                          event.currentTarget.style.color = "var(--color-gray-900)";
                        }}
                        onMouseLeave={(event) => {
                          event.currentTarget.style.color = "var(--color-gray-400)";
                        }}
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}

                <button
                  type="button"
                  onClick={addIngredientLine}
                  className="btn btn-secondary"
                  style={{
                    alignSelf: "flex-start",
                    padding: "8px 18px",
                    fontSize: "14px",
                  }}
                >
                  ＋ Ajouter un ingrédient
                </button>

                {ingredientError && (
                  <p
                    style={{ color: "var(--color-gray-700)", fontSize: "14px" }}
                  >
                    {ingredientError}
                  </p>
                )}
              </div>

              <div className="field-block">
                <span className="field-label">Etapes de preparation</span>
                {recipeForm.etapes.map((etape, index) => (
                  <div
                    key={`etape-${index}`}
                    style={{ display: "flex", gap: "12px", alignItems: "center" }}
                  >
                    <span style={{ minWidth: "22px", color: "var(--color-gray-400)", fontSize: "14px" }}>
                      {index + 1}.
                    </span>
                    <input
                      style={{ flex: 1 }}
                      type="text"
                      placeholder={`Etape ${index + 1}...`}
                      value={etape}
                      onChange={(event) => updateEtape(index, event.target.value)}
                    />
                    {index > 0 && (
                      <button
                        type="button"
                        onClick={() => removeEtapeLine(index)}
                        aria-label="Supprimer l'etape"
                        style={{
                          color: "var(--color-gray-400)",
                          background: "none",
                          border: "none",
                          fontSize: "18px",
                          cursor: "pointer",
                          padding: 0,
                        }}
                        onMouseEnter={(event) => {
                          event.currentTarget.style.color = "var(--color-gray-900)";
                        }}
                        onMouseLeave={(event) => {
                          event.currentTarget.style.color = "var(--color-gray-400)";
                        }}
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  onClick={addEtapeLine}
                  className="btn btn-secondary"
                  style={{ alignSelf: "flex-start", padding: "8px 18px", fontSize: "14px" }}
                >
                  ＋ Ajouter une etape
                </button>
              </div>

              <label className="field-block">
                <span className="field-label">Temps de preparation</span>
                <div className="input-with-suffix">
                  <input
                    type="number"
                    min="1"
                    placeholder="En minutes"
                    value={recipeForm.prepTimeMinutes}
                    onChange={(event) =>
                      setRecipeForm((prev) => ({
                        ...prev,
                        prepTimeMinutes: event.target.value,
                      }))
                    }
                    required
                  />
                  <span className="input-suffix">min</span>
                </div>
              </label>

              <button
                className="btn btn-primary submit-full"
                type="submit"
                disabled={!token}
              >
                Publier la recette
              </button>
            </form>
          </article>
        </section>

        <section id="recipes" className="recipes-section">
          <div className="section-header">
            <h2>Recettes</h2>
            <button
              onClick={loadRecipes}
              className="btn btn-secondary"
              type="button"
            >
              Actualiser
            </button>
          </div>

          {loadingRecipes && <p>Chargement...</p>}

          <div className="recipes-grid">
            {recipes.map((recipe) => (
              <article key={recipe._id} className="card recipe-card">
                <button
                  type="button"
                  className="recipe-card-button"
                  onClick={() => setSelectedRecipe(recipe)}
                >
                  <div className="badge-row">
                    <span className="badge">
                      {recipe.category || "general"}
                    </span>
                    <span className="badge">{recipeTotalTime(recipe)} min</span>
                  </div>
                  <h3>{recipe.title}</h3>
                  <p className="recipe-description">{recipe.description}</p>
                  <div className="meta-row">
                    <span className="meta">
                      {recipe.author?.username || "Anonyme"}
                    </span>
                    <span className="meta">{formatDate(recipe.createdAt)}</span>
                  </div>
                </button>
              </article>
            ))}
          </div>
        </section>

        <section id="detail" className="card detail-section">
          <h2>Detail recette</h2>
          {selectedRecipe ? (
            <>
              <div className="detail-header">
                <div className="badge-row">
                  <span className="badge">
                    {selectedRecipe.category || "general"}
                  </span>
                  <span className="badge">
                    {recipeTotalTime(selectedRecipe)} min
                  </span>
                </div>
                <h1 className="detail-title">{selectedRecipe.title}</h1>
                <p className="detail-author">
                  {selectedRecipe.author?.username || "Anonyme"}
                </p>
              </div>

              <div className="detail-divider" />

              <article className="detail-block">
                <h3>Ingredients</h3>
                <div className="ingredients-list">
                  {(selectedRecipe.ingredients || []).map(
                    (ingredient, index) => (
                      <p key={`${ingredient.nom}-${index}`}>
                        {ingredient.nom} - {ingredient.quantite}
                      </p>
                    ),
                  )}
                </div>
              </article>

              {(selectedRecipe.etapes || []).length > 0 && (
                <article className="detail-block">
                  <h3>Etapes de preparation</h3>
                  <ol style={{ paddingLeft: "20px", lineHeight: "1.8" }}>
                    {selectedRecipe.etapes.map((etape, index) => (
                      <li key={index}>{etape}</li>
                    ))}
                  </ol>
                </article>
              )}

              <article className="comments-section">
                <h3>Commentaires</h3>
                <form onSubmit={createComment} className="form-stack compact">
                  <label className="field-block">
                    <span className="field-label">Ton commentaire</span>
                    <textarea
                      placeholder="Ton commentaire"
                      value={commentText}
                      onChange={(event) => setCommentText(event.target.value)}
                      required
                    />
                  </label>
                  <div className="form-row-2">
                    <label className="field-block">
                      <span className="field-label">Note</span>
                      <input
                        type="number"
                        min="1"
                        max="5"
                        value={rating}
                        onChange={(event) => setRating(event.target.value)}
                      />
                    </label>
                    <div className="button-align-end">
                      <button
                        className="btn btn-primary"
                        type="submit"
                        disabled={!token}
                      >
                        Commenter
                      </button>
                    </div>
                  </div>
                </form>

                <ul className="comment-list">
                  {comments.map((comment) => (
                    <li key={comment._id}>
                      <p>{comment.content}</p>
                      <small>
                        Note {comment.rating}/5 -{" "}
                        {comment.author?.username || "Anonyme"}
                      </small>
                    </li>
                  ))}
                </ul>
              </article>

              {isRecipeOwner && (
                <button
                  className="btn btn-danger"
                  type="button"
                  onClick={handleDeleteRecipe}
                  style={{ alignSelf: "flex-start" }}
                >
                  Supprimer la recette
                </button>
              )}
            </>
          ) : (
            <p>
              Selectionne une recette dans la grille pour afficher son detail.
            </p>
          )}
        </section>
      </main>

      <footer className="footer">
        <div className="container footer-inner">
          <p>Cahier de Recettes - Interface minimaliste.</p>
        </div>
      </footer>
    </div>
  );
}

export default App;
