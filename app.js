const express = require('express')
const {open} = require('sqlite')
const sqlite3 = require('sqlite3')
const path = require('path')

const app = express()
app.use(express.json())

const dbPath = path.join(__dirname, 'cricketMatchDetails.db')
let db = null

const initializeDBAndServer = async () => {
  try {
    db = await open({
      filename: dbPath,
      driver: sqlite3.Database,
    })
    app.listen(3000, () => {
      console.log('Server running at http://localhost:3000/')
    })
  } catch (error) {
    console.log('DB Error: ' + error.message)
    process.exit(1)
  }
}

initializeDBAndServer()

const convertPlayerDBObjectToResponseObject = playerObject => {
  return {
    playerId: playerObject.player_id,
    playerName: playerObject.player_name,
  }
}

const convertMatchDBObjectToResponseObject = matchObject => {
  return {
    matchId: matchObject.match_id,
    match: matchObject.match,
    year: matchObject.year,
  }
}

// 1. Get players API

app.get('/players/', async (request, response) => {
  const getPlayersQuery = `
        SELECT 
            *
        FROM 
            player_details;`

  const playersArray = await db.all(getPlayersQuery)
  response.send(
    playersArray.map(eachObject =>
      convertPlayerDBObjectToResponseObject(eachObject),
    ),
  )
})

// 2. Get player API

app.get('/players/:playerId', async (request, response) => {
  const {playerId} = request.params
  const getPlayerQuery = `
    SELECT 
      *
    FROM 
      player_details
    WHERE 
      player_id=${playerId};`

  const playerObject = await db.get(getPlayerQuery)
  response.send(convertPlayerDBObjectToResponseObject(playerObject))
})

// 3. Update player API

app.put('/players/:playerId/', async (request, response) => {
  const {playerId} = request.params
  const {playerName} = request.body
  const updatePlayerQuery = `
    UPDATE 
      player_details
    SET 
      player_name = '${playerName}'
    WHERE 
      player_id = ${playerId};`

  await db.run(updatePlayerQuery)
  response.send('Player Details Updated')
})

// 4. Get match details API

app.get('/matches/:matchId', async (request, response) => {
  const {matchId} = request.params
  const getMatchDetailsQuery = `
    SELECT 
      *
    FROM
      match_details
    WHERE 
      match_id = ${matchId}`

  const matchDetailsObject = await db.get(getMatchDetailsQuery)
  response.send(convertMatchDBObjectToResponseObject(matchDetailsObject))
})

// 5. Get all matches of player API

app.get('/players/:playerId/matches', async (request, response) => {
  const {playerId} = request.params
  const getPlayerMatchesQuery = `
    SELECT 
      *
    FROM
      player_match_score
      NATURAL JOIN
      match_details
    WHERE 
      player_id = ${playerId}`

  const matchesArray = await db.all(getPlayerMatchesQuery)
  response.send(
    matchesArray.map(eachObject =>
      convertMatchDBObjectToResponseObject(eachObject),
    ),
  )
})

// 6. Get players of match API

app.get('/matches/:matchId/players', async (request, response) => {
  const {matchId} = request.params
  const getPlayersOfMatchQuery = `
    SELECT 
      *
    FROM 
      player_details
      NATURAL JOIN
      player_match_score
    WHERE 
      match_id=${matchId};`

  const playersArray = await db.all(getPlayersOfMatchQuery)
  console.log(playersArray)
  response.send(
    playersArray.map(eachObject =>
      convertPlayerDBObjectToResponseObject(eachObject),
    ),
  )
})

// 7. Get stats of player API

app.get('/players/:playerId/playerScores', async (request, response) => {
  const {playerId} = request.params
  const getStatsOfPlayerQuery = `
    SELECT 
      player_id AS playerId,
      player_name AS playerName,
      SUM(score) AS totalScore,
      SUM(fours) AS totalFours,
      SUM(sixes) AS totalSixes
    FROM
      player_details
      NATURAL JOIN
      player_match_score
    WHERE
      player_id = ${playerId}`

  const statsOfPlayerObject = await db.get(getStatsOfPlayerQuery)
  response.send(statsOfPlayerObject)
})

module.exports = app
