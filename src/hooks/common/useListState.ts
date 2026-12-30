import { useEffect, useState } from "react";

const SEARCH_DELAY = 300;
/** Lo que admite la API. */
const MAX_SEARCH_LENGTH = 100;

/** El texto de búsqueda para la API: espera a que se deje de escribir. */
export const useSearchParam = (text: string): string | undefined => {
  const [search, setSearch] = useState(text);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(text), SEARCH_DELAY);
    return () => clearTimeout(timer);
  }, [text]);

  return search.trim().slice(0, MAX_SEARCH_LENGTH) || undefined;
};

/** Texto de búsqueda y página de un listado que filtra la API. */
export const useListState = () => {
  const [searchTerm, setSearchTermState] = useState("");
  const [page, setPage] = useState(1);
  const search = useSearchParam(searchTerm);

  const setSearchTerm = (value: string) => {
    setSearchTermState(value);
    setPage(1);
  };

  return { searchTerm, setSearchTerm, search, page, setPage };
};
