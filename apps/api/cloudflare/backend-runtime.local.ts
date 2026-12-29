// Local only. Never deploy.
import {createSecureBackend} from "./secure-backend.ts";
export default createSecureBackend({auth:{async getUser(token){return token==="fixture-document-user"?{data:{user:{id:"fixture",is_anonymous:false}}}:{error:true};}}});
