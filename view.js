//this .js is for decryption--after opening te file

const pasteContent=document.getElementById("pasteContent");
//const pasteId=window.location.pathname.split("/").pop();  // eg like https://p/abc123 becomes["https:","","p","abc123"] when pop last becomes abc123 which is our id
const pasteId = new URLSearchParams(window.location.search).get("id");  //window.location.search returns /p/abc123 then id is abc123
const keyString=window.location.hash.substring(1);  //we get #Seb234 , substring(1) removes #->so we left with Seb234->secret key
console.log(pasteId);
console.log(keyString);
async function getPaste(){ //trying to decode the info
    try{
        const response=await fetch("http://localhost:3000/paste/"+pasteId);   //sende request to backent to get data
        const data=await response.json();  //the ans is in json format->object
        console.log(data);
        //if request failed
        if(!response.ok){
            pasteContent.textContent=data.message;
            return;
        }
        const keyBytes=base64UrlToBytes(keyString); //we generated a cryptographic key using the Web Crypto API. ...That key was converted into Base64URL format so that it could be placed inside the URL//Now we need to reverse that conversion.. //converts our secret message to bytes  
                                                       //converting back to bytes
        const key=await crypto.subtle.importKey(      //converting bytes to readable form
            "raw",       //key is provided as raw bytes
            keyBytes,     //this is provided
            {
                name:"AES-GCM"   //algo used
            },
            false,   //not exportable as its secret
            ["decrypt"]      //only decrypt
        );
        const iv=base64UrlToBytes(data.iv);    //converts iv from base64 to bytes
        const ciphertext=base64UrlToBytes(data.ciphertext);   //convert this also
        
        //now we are going to decrypt
        const decrypted=await crypto.subtle.decrypt({
            name:"AES-GCM",
            iv:iv
        },key,ciphertext);    //decrypt these 

        //crypto.subtle.decrypt() return =s an array buffer of bytes and not string so we gotta convert it 
        const decoder=new TextDecoder()  //"tool" to convert bytes to text
        const message=decoder.decode(decrypted);   //converts bytes to strings
        
        pasteContent.innerHTML=message;  //displays the decrypted message 
        pasteContent.classname="language-"+data.language;    //creates a class for pastecontent
        hljs.highlightElement(pasteContent);    //this is for highlighting
    
    }catch(error){
            pasteContent.textContent="Unable to open this paste:";
            console.log(error);
        }
        
    }

    //for converting backk to readable format
    //we are converting base 64 to bytes
    function base64UrlToBytes(base64Url){
        let base64=base64Url.replace(/-/g,"+").replace(/_/g,"/");   //reversing the process->replacing - with + and _with /
        const padding="=".repeat((4-base64.length%4)%4);
        base64+=padding;       //putting = back which we removed before (remember?)
        const binary=atob(base64);   //converts base64 to binary
        const bytes=new Uint8Array(binary.length); //converts to an array of  initailly 0 0 0 0 ...
        for(let i=0;i<binary.length;i++){
            bytes[i]=binary.charCodeAt(i);   //converts to bytes //a and fills the array with byte values

        }
        return bytes;  //return that array
}




getPaste();