import {
  StrictMode,
  useState,
  useMemo,
  createContext,
  useContext,
  useEffect,
} from "react";
import { createRoot } from "react-dom/client";
import { ApolloClient, InMemoryCache, ApolloProvider, createHttpLink } from "@apollo/client";
import { setContext } from "@apollo/client/link/context";
import { MyPokedexProvider } from "./lib/MyPokedexContext";
import { useAuthStore } from "./lib/authStore";
import { GRAPHQL_ENDPOINT } from "./lib/apiConfig";
import App from "./App.tsx";
import { BrowserRouter } from "react-router-dom";
import "./index.scss";

// ─── Apollo Client ────────────────────────────────────────
const httpLink = createHttpLink({
  uri: GRAPHQL_ENDPOINT,
});

const authLink = setContext((_, { headers }) => {
  const token = useAuthStore.getState().token;
  return {
    headers: {
      ...headers,
      authorization: token ? `Bearer ${token}` : "",
    }
  }
});

const client = new ApolloClient({
  link: authLink.concat(httpLink),
  cache: new InMemoryCache({
    typePolicies: {
      Query: {
        fields: {
          pokemonList: {
            keyArgs: ["limit", "search", "type", "gen", "ids", "region", "game", "maxGen"],
            merge(existing, incoming, { args }) {
              const offset = args?.offset || 0;
              const merged = offset > 0 && existing ? existing.results.slice() : [];
              for (let i = 0; i < incoming.results.length; ++i) {
                merged[offset + i] = incoming.results[i];
              }
              return { ...incoming, results: merged };
            },
          },
        },
      },
    },
  }),
});

export const ColorModeContext = createContext({ mode: "dark", toggleColorMode: () => {} });
export function useColorMode() {
  return useContext(ColorModeContext);
}

// ─── Root ──────────────────────────────────────────────────
function Root() {
  const [mode, setMode] = useState<"light" | "dark">(() => {
    const saved = localStorage.getItem("elite-pokedex-theme");
    if (saved === "light" || saved === "dark") return saved;
    return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  });

  // Sync mode with HTML class for local SCSS themes
  useEffect(() => {
    document.documentElement.classList.toggle("dark", mode === "dark");
    document.documentElement.setAttribute("data-theme", mode);
    localStorage.setItem("elite-pokedex-theme", mode);
  }, [mode]);

  const colorMode = useMemo(
    () => ({
      mode,
      toggleColorMode: () =>
        setMode((prev) => (prev === "dark" ? "light" : "dark")),
    }),
    [mode],
  );

  return (
    <ColorModeContext.Provider value={colorMode}>
      <ApolloProvider client={client}>
        <MyPokedexProvider>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </MyPokedexProvider>
      </ApolloProvider>
    </ColorModeContext.Provider>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
