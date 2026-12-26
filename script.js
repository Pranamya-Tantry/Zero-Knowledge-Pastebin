let pasteContent=document.getElementById("pasteContent");
let language=document.getElementById("language");
let expiry=document.getElementById("expiry");
let burn=document.getElementById("burn");
let createLink=document.getElementById("createLink");
let display=document.getElementById("display");   //we can declare all these as const also

async function generateSecretKey(){
    const key=await crypto.subtle.generateKey({  //await until u get secret key
        name:"AES-GCM",   //use this algo to get secret key
        length:256     
        },true,["encrypt","decrypt"] //"true: means key is extractable(should be used in url), key needs to allow encrypt decrypt"
    );
    return key;          //return the encrypted value
}  

function generateIV(){
    const iv=crypto.getRandomValues( //get the random iv value (random iv has 12 bytes)
        new Uint8Array(12)   //create array capable of holding 12 bytes
    );
    return iv;        //return iv
}



async function encryptMessage(message,key,iv){
    const encoder=new TextEncoder();      //converts to bytes
    const encodedMessage=encoder.encode(message);    // gives the message as bytes....eg "Hello" encoded msg[12,56,77,3,48] ciphertext="63yfgbfhhf".(encoding and encryption are 2 diff)
    const ciphertext=await crypto.subtle.encrypt({   //converts the bytes to encrypted format
        name:"AES-GCM",    //uding this algo
        iv:iv           //this iv
    },key,encodedMessage);    //use convert,secretkey,encoded msg
    return ciphertext;
}

//to convert to base 64
//ciphertext should be converted to json so it can be stored and send in secret key in URL
function bytesToBase64Url(input){  //the byte form is the input
    const bytes=new Uint8Array(input)  //coverts the bytes into an array of bytes form ["12","34"..]
    let binary="";      //emppty string--here we store our base 64
    for(let i=0;i<bytes.length;i++){
        binary+=String.fromCharCode(bytes[i])  //converts the bytes into strings..eg 12 as "Se"
    }
    let result=btoa(binary); //here this converts binary "string"  to base 64 "string"   (easier to share)
    return result.replace(/\+/g,"-").replace(/\//g,"_").replace(/=/g,"");  //base 64 url   //replaces + with - then / with _ then = with ""(basically removes =)
}       //bytes->binary string->base 64->base 64 url (base 64 has+=/ which can casue possible url issues--so we remove..thatsis base64 "string")                                                                //extra /\bullshit for syntax reasons


//detect when button is clicked
createLink.addEventListener("click", async function(){
    let message=pasteContent.value;  //gets the value in the textbox
    if(message==""){
        alert("Pls enter your message");
        return;
    }   

    //get other field value
    let SelectedLang=language.value;
    let SelectedExpiry=expiry.value;
    if(SelectedLang==""){
        alert("You didnt select a language");
        return;
    }
    let burnEnabled=burn.checked;         //checks if its ticked or not  true or false
    display.innerHTML="Message received successfully"+"<br>"+"<br>"+
                        "Characters: "+message.length+"<br>"+
                        "Language: "+SelectedLang+"<br>"+
                        "Expiry: "+SelectedExpiry+" seconds"+"<br>"+
                        "Burn after Reading: "+burnEnabled+"<br>";
    
    const key=await generateSecretKey(); //generate secret key
    const iv=generateIV();  //generate iv  //no await cus this func doesn thave async or await --look up
    const ciphertext=await encryptMessage(message,key,iv);

    let rawkey=await crypto.subtle.exportKey("raw",key);   //means secret key ->raw means we want actual bytes
                                                           //give me raw bytes of that secret key cus our bytesTo base64 func needs bytes not actual crypto value
    //convert all to base64url
    let keyString=bytesToBase64Url(rawkey);    //convert secretkey,iv,ciphertext to base64URLstring
    let ivString=bytesToBase64Url(iv);
    let ciphertextString=bytesToBase64Url(ciphertext);

    //we need to store in backend
    const Data={
        ciphertext:ciphertextString,    //this is in base64string url
        iv:ivString,
        language:SelectedLang,
        expiry:SelectedExpiry,
        burn:burnEnabled
    };
    const jsonData=JSON.stringify(Data);    //backend can unserstand only json we preparing it in json format
    
    //send data to backend using fetch
    const response=await fetch("https://zero-knowledge-pastebin.onrender.com/create",{
        method:"POST",              //we are poting(storing in backend)
        headers:{
            "Content-Type":"application/json"    //type of test sent is json
        },body:jsonData         //header is tyope and body is content
    });
    if(!response.ok){             //checking whether backend successfully received
        throw new Error("Failed to save posts");
    }
    const result=await response.json();//no need of thios //whether successful or not--that message(not display) //converts the response sent to backend to java script format again
    console.log(result);

    const shareableLink=window.location.origin+window.location.pathname.replace(/\/[^/]*$/, "/")+"view.html?id="+result.id+"#"+keyString;   
    //window.location.origin returns-http://localhost:5500-----//localhost fro render backend we did https://zero-knowledge-pastebin.onrender.com
    //asks it to open view.html page
    //what is result.id->when we store in backend, each data has an id to identify it.    //when we sent to server
    //"#"+keyString-> # + our secret key
    //eg -window.location.origin = "http://localhost:5500"; result.id = "abc123"; keyString = "MYSECRETKEY";
    //final link->http://localhost:5500/p/abc123#MYSECRETKEY
    display.innerHTML+=`
        <p>Link generated Successfully</p>
        <a href="${shareableLink}">${shareableLink}</a>
    `;
});
