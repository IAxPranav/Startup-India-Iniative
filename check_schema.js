import mysql from 'mysql2/promise';

async function run(){
  const conn = await mysql.createConnection({host:'localhost',user:'root',password:'Pranav@2008',database:'startup_portal'});
  try{
    const [cols] = await conn.query("SELECT COLUMN_NAME, COLUMN_TYPE FROM information_schema.COLUMNS WHERE TABLE_SCHEMA='startup_portal' AND TABLE_NAME='messages'");
    console.log('messages table columns:');
    console.table(cols);
  }catch(e){
    console.error('Error querying information_schema:', e.message);
  }finally{ await conn.end(); }
}
run();
