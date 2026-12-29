import backend from "./secure-backend.ts";
import {withCors} from "./cors.mjs";
export default withCors(backend);
