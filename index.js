import express from "express";
const app=express();
import pg from "pg";
import bodyparser from "body-parser";
app.use(bodyparser.urlencoded({extended:true}));
app.use(express.static("public"));
app.set("view engine", "ejs");



import session from "express-session";
app.use(session({
  secret: "your_secret_key",
  resave: false,
  saveUninitialized: false
}));

const db=new pg.Client({
    user:"postgres",
    host:"localhost",
    database:"world",
    password:"dinesh584200",
    port:5432
});
db.connect();




var port=3000;
var text;



const today=new Date();
var date=today.getDate() + "/" +(today.getMonth() + 1) + "/" +today.getFullYear();
var day=today.getDay();
switch(day){
    case 0:day="Sunday Date:";break;
    case 1:day="Monday Date:";break;
    case 2:day="Tuesday Date:";break;
    case 3:day="Wednesday Date:";break;
    case 4:day="Thursday Date:";break;
    case 5:day="Friday Date:";break;
    case 6:day="Saturday Date:";break;
}


app.get("/",(req,res)=>{  //signup page
    res.render("index.ejs",{
        text:"By clicking Sign up, you agree to the terms of use.",
        day:day,
        date:date
    });
});



app.post("/signin",async(req,res)=>{
    const { username, password } = req.body;
    const result =await db.query("select * from UserData where username=$1",[username]);
    if(result.rows.length==0){
    await db.query("INSERT INTO UserData (username, password) VALUES ($1, $2)",[username, password],(err,result)=>{
            if(err){
                console.log("error excuting query",err.stack);
            }
            else{
                console.log("user data",result.rowCount);
            }
    res.render("index.ejs",{
        text:"you signup succesfully",
        day:day,
        date:date,
    });
    });
    }
    else{
        res.render("index.ejs",{
        text:"you already signup",
        day:day,
        date:date,
    });
    }
        
});



app.get("/login1",(req,res)=>{ //login page
    res.render("login.ejs",{
        text: "",
        day:day,
        date:date
    });
});


 
app.post("/dashboard",(req,res)=>{
    var username1=req.body.username.trim();
    var password1=req.body.password.trim();
    //var user_id=req.body.password.trim();
    db.query("select password from UserData where username=$1",[username1],(err,result)=>{
        if(err){
            console.error("Error executing query",err.stack);
        }
        if (result.rows.length === 0) {
                return res.render("login.ejs", {
                    text: "User not found",
                    day: day,
                    date: date,
                    //error:""
                });
        }
        const actual_paswd=result.rows[0].password;
        if(actual_paswd==password1){
            req.session.username = username1;
        res.render("dashboard.ejs",{
            username:username1
        });
        }
        else{
            res.render("login.ejs",{
                text:"Incorrect password",
                day:day,
                date:date
            });
        }
    });
});

app.post("/add",async(req,res)=>{
    const title=req.body.title;
    const amount=req.body.amount;
    const category=req.body.category;
    const date=req.body.date;
    const username = req.session.username; 
    await db.query("insert into expenses(title,amount,category,expense_date,user_name) values($1,$2,$3,$4,$5)",[title,amount,category,date,username]);
    res.redirect("/dashboard");
    
    /*catch(err){
        console.log(err);
        res.render("dashboard.ejs",{
            error:"Fill the all the colums"
        })
    }*/ 
});

app.get("/home",(req,res)=>{ 
    res.render("dashboard.ejs",{
        username :req.session.username
    });
});


app.get("/data",async(req,res)=>{ 
    const username1 =req.session.username;
    const result=await db.query("select * from expenses where user_name=($1)",[username1]);
    const total=await db.query("select sum(amount) from expenses where user_name=($1)",[username1]);
    const target=await db.query("select * from monthly_target where user_name=($1)",[username1]);
   
   //total:total.rows[0].sum,
        const total1= total.rows[0].sum || 0;
        //target:target.rows[0].target,
        const target1= target.rows.length > 0 ? target.rows[0].target : 0;
        const remainingBudget=target1-total1;
    res.render("data.ejs",{
        data:result.rows,
        //total:total.rows[0].sum,
        total: total1,
        //target:target.rows[0].target,
        target: target1, 
        remainingBudget:remainingBudget,
        username :username1
    });
});

app.post("/setTarget",async(req,res)=>{
    const target=req.body.target;
    const username = req.session.username; 
    const result=await db.query("select * from monthly_target where user_name=$1",[username]);
    if(result.rows.length==0){
        await db.query("insert into monthly_target(target,user_name) values($1,$2)",[target,username]);
    }
    else{
        await db.query("update monthly_target set target=($1) where user_name=($2)",[target,username]);
    }
    res.redirect("/dashboard");
});
app.get("/dashboard",(req,res)=>{
    res.render("dashboard.ejs",{
        username :req.session.username
    })
})


app.post("/delete/:id", async (req, res) => {
    const id = req.params.id;

    await db.query("DELETE FROM expenses WHERE id = $1", [id]);

    res.redirect("/data"); // refresh page
});


app.get("/analyze",async(req,res)=>{
    const username =req.session.username;
    /*const result = await db.query(
        "SELECT category, SUM(amount) as total FROM expenses WHERE user_name=$1 GROUP BY category",
        [username1]
    );*/


    const categoryData = await db.query(
        "SELECT category, SUM(amount) as total FROM expenses WHERE user_name=$1 GROUP BY category",
        [username]
    );

    const monthlyData = await db.query(
        `SELECT TO_CHAR(expense_date, 'Mon') as month, 
         SUM(amount) as total 
         FROM expenses 
         WHERE user_name=$1 
         GROUP BY month`,
        [username]
    );

    const trendData = await db.query(
        "SELECT expense_date, amount FROM expenses WHERE user_name=$1 ORDER BY expense_date",
        [username]
    );

    res.render("analyze.ejs", {
        categoryData: categoryData.rows,
        monthlyData: monthlyData.rows,
        trendData: trendData.rows,
        username: username
    });
});

app.listen(3000,()=>{
    console.log(`Server is running on the port ${port}`);
});