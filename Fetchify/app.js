import fetchify from "./04_fetchify_demo.js";

const api = fetchify.create({
    baseUrl: 'http://localhost:3000',
    timeout: 100,
    headers: {'Content-Type': 'application/json', 'x-api-key': 'key'}   // It should be optional for users, So for that, the creator has to write a default behaviour inside that Class...
}) ;


api.addRequestInterceptors(   // It takes 2 functions...  // see Official Docs : 'https://axios-http.com/docs/interceptors'
    function(config) { 
        console.log("Intercepting the request...") 
        return config ;
    } , 
    function (err) {
        return Promise.reject(err) ;
    }
)

api.addResponseInterceptors(
    function(response) {
        console.log('Response received...') ;
        return response ;
    } ,
    function(err) {
        return Promise.reject(err) ;
    }
)


async function main() {
    try {
        // GET request
        const response = await api.get('/todos', { timeout: 1000 }) ;   // add additional configuration per request using the second parameter...
        console.log("GET Data (First 2):", response.data) ;
    
        // POST request example
        const newTodo = {
            id: "4",
            title: "New Data",
            completed: false
        }
        
        const postRes = await api.post('/todos', newTodo);
        console.log("POST Result:", postRes.data);
        

         // PUT request example
        const updateTodo = {
            title: 'Updated Todo',
            completed: true
        }

        const putResponse  = await api.put('/todos/3', updateTodo)
        console.log("putResponse: ", putResponse.data) ;

         // DELETE request example
        const deleteResponse = await api.delete('/todos/3')
        console.log('DELETE successful:', deleteResponse.statusText)


    } catch (error) {
        console.error("Main execution error:", error)
    }
}
main() ;