/* When a staged page is two columns, words beside the picture. Everything else
   is one column with the picture in a panel on top. styles/stage.css has the
   same query, and a test holds the two together: the picture is framed by this
   one and the page by that one, and they have to agree. */
export const TWO_COLUMNS = "(min-width: 900px) and (min-height: 560px) and (min-aspect-ratio: 1/1)";
