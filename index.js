const mongoose = require('mongoose');
const fs = require("fs");
const csv = require("csv-parser");


// mongoDB connection
mongoose.connect("mongodb://127.0.0.1:27017/malDB")
.then(()=>console.log("MongoDB connected successfully."))
.catch(err=>console.log(err));


// Scheama design
const mallSchema= new mongoose.Schema({
    mallName: String,
    city: String,
    state: String,
    googleMap:String,
    brands: [{
        brandName: String,
        mapLink: String
    }]
});

const Mall= mongoose.model("Mall",mallSchema);

// CSV file read
function readCSV(filePath){
    return new Promise((resolve,reject)=>{
        const results = [];
        fs.createReadStream(filePath)
        .pipe(csv())
        .on("data",(data)=>results.push(data))
        .on("end",()=>resolve(results))
        .on("error",(error)=>reject(error));
    });
}

// logic build

async function processData() {
    const malls =JSON.parse(fs.readFileSync("mall.json"));
    const brandSheet = await readCSV("Offlinedump-new(Sheet1).csv");

   //  console.log(brandSheet);

    const brandList = brandSheet.map(b=>({
        brandName: b.name,
        mapLink:b.offline_redeemurl,
        brandLower: b.name.toLowerCase()
    }));

    for(let mall of malls){
        // console.log(mall);
        const storeList = mall.directory.map(s=>s.toLowerCase());
        let matchedBrands = new Map();

        for(let store of storeList){
            for(let brand of brandList){
                if(store.includes(brand.brandLower)){
                    matchedBrands.set(brand.brandName,{
                        brandName:brand.brandName,
                        mapLink:brand.mapLink
                    });
                }
            }
        }

        if(matchedBrands.size>0){
            await Mall.create({
                mallName:mall.mallName,
                city:mall.city,
                state:mall.state,
                brands: Array.from(matchedBrands.values())
            });
        }


    }

    console.log("Data saved successfully");
    mongoose.connection.close();
}
processData();



