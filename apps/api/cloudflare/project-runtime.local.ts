import {projectApi} from "./project-api.mjs";
// TEST ONLY: synthetic identities. Never deploy.
const authClient={auth:{async getUser(token){return ["fixture-a","fixture-b","fixture-new"].includes(token)?{data:{user:{id:token,is_anonymous:false}}}:{error:true};}}};
export default {fetch(request,env){return projectApi(request,env.DB,authClient);}};
