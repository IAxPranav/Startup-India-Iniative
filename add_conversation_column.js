import mysql from 'mysql2/promise';

async function run(){
  const conn = await mysql.createConnection({host:'localhost',user:'root',password:'Pranav@2008',database:'startup_portal'});
  try{
    const [cols] = await conn.query("SELECT COUNT(*) as cnt FROM information_schema.COLUMNS WHERE TABLE_SCHEMA='startup_portal' AND TABLE_NAME='messages' AND COLUMN_NAME='conversation_id'");
    if(cols && cols[0] && cols[0].cnt === 0){
      console.log('Adding conversation_id column to messages');
      await conn.query('ALTER TABLE messages ADD COLUMN conversation_id INT NULL');
      console.log('Added conversation_id');
    } else {
      console.log('conversation_id already exists');
    }
  }catch(e){
    console.error('Error:', e.message);
  }finally{ await conn.end(); }
}
run();
