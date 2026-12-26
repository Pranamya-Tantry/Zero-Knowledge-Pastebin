//server.js to load the tools for our backend and to connect the db to mongodbs
const {randomUUID}=require("crypto");  //to generate unique id (for abc123 part)
const express=require("express")   //load express.js and store it in express
const cors=require("cors");    //cross origin resourse sharing(bridge btw frontent and backend)[Fontect-localhost 5000--Backend: localhost:3000
const mongoose=require("mongoose");
require("dotenv").config();   //port ad mongo_uri(id) is in .env(environmet variables)
mongoose.connect(process.env.MONGO_URI)    //tries to establish connection  //process.env.MONGO_URIextracts info
.then(()=>{
    console.log("Connected to MongoDB!");
})
.catch((error)=>{ //if error occured
    console.log("MongoDB connection error:",error);   //prints the error
});
const Schema=new mongoose.Schema({     //we need to tell server what data my db wiill contain
    id:String,   //id- type is string
    ciphertext:String,
    iv:String,
    language:String,
    expiry:Number,
    burn:Boolean,
    createdAt:{           //stores the "expires at time"--but declaration is date.now(the  we update it) 
        type:Date,      //type is date   //we use  TTL-Time to live--feature where mongodb can automaticallyy remove expired elements
        default:Date.now    //automatically date is the default date(date at which db item is created)
    }//backend gives this----createdAt: new Date(Date.now() + Number(data.expiry) * 1000)--expired date
});          
//creatign a TTL index--Time to live--feature where mongodb can automaticallyy remove expired elements
Schema.index(    //creates an index in mongo db for ttl
    {createdAt:1},   //index the "created-at" field. 1 means ascending order
    {expireAfterSeconds:0}   //0 means delete the doc as soon as its CreatedAt time is reached
);

const noteModel=mongoose.model("Paste",Schema)     //store details in noteModel

const app=express();
app.use(cors());//we need cors cus frontend and bckend run on diff origins. one in front->127.34... and other is back-> localhost
app.use(express.json());  //allows backend to read incoming json data and convert to js
app.post("/create",async (req,res)=>{  //async cus await //what to ut inside link//we used post in script.js
    const data=req.body;     //gets the data sent by frontend and stores it in data
    console.log(data);    //prsints received data
    const id=randomUUID();
    const newPaste=new noteModel({       //for database--creating new entry
        id:id,
        ciphertext:data.ciphertext,
        iv:data.iv,
        language:data.language,
        expiry:data.expiry,
        burn:data.burn,     //all this infor to be stored in backend (info given from frontend)
        createdAt:new Date(Date.now()+Number(data.expiry)*1000) // stores the actual expiry date instead //gives the time (number )it was created since jan 1 1970 in ms   
    });
    await newPaste.save();     //saves it in backend

    res.json({     //sends json response from backend to frontend on success of saveing
        message:"Paste received successfully!",
       // id:"abc123"       //if it is "abc123", every user will get same id so make it unique
        id:id    //now unique id--for sharebable link
    });
});

//when someone tries to open the link(after geenration)--/paste/:id"is basically url
app.get("/paste/:id",async(req,res)=>{    //get the info from that id fromm MONGO DB---message
    try{                     //recerives this --fetch("http://localhost:3000/paste/abc123");  params extracts abc123
        const id=req.params.id;  //extracts  the id
        let paste=await noteModel.findOne({id:id});   //find the info conatingn id
        console.log("Expiry:", paste?.expiry);    //means access expiry only in paste is null or missing(chaining condition)--for debugging
        console.log("Created at:", paste?.createdAt);  ////means access createdAt only in paste is null or missing
        console.log("Current time:", Date.now());



        if(!paste)             //if paste not found
        {
            return res.status(404).json({
                message:"Paste not found"
            });
        }
        const expiryTime=paste.createdAt.getTime();    //getTime converts to Date object into ms(millsec) since jan 1 1970   //cretedAt gives ms but its a js object--so we need to convert
        if(Date.now()>=expiryTime){    //Date.now()=gets current time in ms fron 1 jan 1970
            await noteModel.deleteOne({id:id});
            return res.status(410).json({
                message:"Paste has expired"
            });
        }
    
        //if they said-burn it
        if(paste.burn==true){
            paste=await noteModel.findOneAndDelete({id:id});
            if(!paste){
                return res.status(404).json({
                    message:"Paste not found"
                });
            }
        }
        //send paste data  --used to make link---we dont send secretkey
        res.json({       //if past exists ////sends json response from backend to frontend
            ciphertext:paste.ciphertext,
            iv:paste.iv,
            language:paste.language,
            burn:paste.burn
        });    
    }catch(error){
        console.log("GET route error:",error);
        res.status(500).json({
            message:"Server error"
        });
    }
});
//makes server at port 3000 ready to take req from frontend
app.listen(3000,()=>{  //starts the backend server and makes it listen to port 3000
    console.log("Server is  running on port 3000");
});
//for link in terminal folder run "node"