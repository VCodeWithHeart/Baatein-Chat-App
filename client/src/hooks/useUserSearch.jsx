// hooks/useUserSearch.js
import { useState, useRef, useEffect } from "react";
import { useApi } from "@/hooks/useApi";

export const useUserSearch = () => {
  const [searchText, setSearchText] = useState("");
  const [hasSearched, setHasSearched] = useState(false);
  const [userSearchResults, setUserSearchResults] = useState([]);
  const debounceRef = useRef(null);
  const requestSequenceRef = useRef(0);

  const {
    loading: isUsersLoading,
    error: isUserLoadingError,
    fetchData: fetchUsers,
    cancelRequest,
  } = useApi("/users/search");

  const searchHandler = async (text) => {
    const requestSequence = ++requestSequenceRef.current;
    setSearchText(text);
    clearTimeout(debounceRef.current);
    cancelRequest();

    if (!text.trim()) {
      setUserSearchResults([]);
      setHasSearched(false);
      return;
    }

    debounceRef.current = setTimeout(async () => {
      try {
        const response = await fetchUsers(null, {
          params: { q: text },
        });
        if (requestSequence === requestSequenceRef.current) {
          setUserSearchResults(response?.data || []);
          setHasSearched(true);
        }
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Search error:", error);
        }
      }
    }, 500);
  };

  const resetSearch = () => {
    requestSequenceRef.current += 1;
    clearTimeout(debounceRef.current);
    cancelRequest();
    setSearchText("");
    setUserSearchResults([]);
    setHasSearched(false);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearTimeout(debounceRef.current);
      cancelRequest();
    };
  }, [cancelRequest]);

  return {
    searchText,
    hasSearched,
    userSearchResults,
    isUsersLoading,
    isUserLoadingError,
    searchHandler,
    setUserSearchResults,
    setSearchText,
    setHasSearched,
    resetSearch,
  };
};
