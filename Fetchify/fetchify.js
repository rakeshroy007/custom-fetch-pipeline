// We use 'Abort controllers' for timeout
// This timeout feature is not just for 'GET' request, its for all type of request... 

class Fetchify {
    defaults = {
        baseUrl: '',
        timeout: 0,
        headers: {
            'Content-Type': 'application/json'   // default header
        },
    }

    requestInterceptors = [] ;  // It looks like --> {successFn, failFn}, {successFn, failFn}...
    responseInterceptors = [] ;

    constructor(config = {}) {
        this.defaults = this.mergeConfig(this.defaults, config) ;
    }

    mergeConfig(def, custom) {  
        return {
            ...def,
            ...custom,
            headers: {   
                ...(def?.headers || {}),
                ...(custom?.headers || {}),
            }
        }
    }

    async request(url, config = {}) {

         const finalConfig = this.mergeConfig(this.defaults, { ...config, url: url })

        // Build the Interceptor Chain
        const chain = [
            ...this.requestInterceptors, 
            {successFn: this.dispatchRequest.bind(this)}, // The actual API call  // This 'dispatchRequest' automatically gets it's parameters from previous Promise when previous promise is resolved...
            ...this.responseInterceptors,
        ] 
        
        // Start the Promise Chain with the Configuration object
        let promise = Promise.resolve(finalConfig)   // start

        for(const { successFn, failFn } of chain ) {
            // promise.then((res) => {}, (err) => {})
            promise = promise.then((res) => {
                try {
                    return successFn(res) 
                } catch (err) {
                    if (failFn) {     // It will handle the 1st and 3rd interceptors... because there is no 'failFn' in 2nd...
                        return failFn(err) ;
                    }

                    return Promise.reject(err) ;  // It will handle error of 2nd...
                }
            }, (err) => {
                if (failFn) {
                    return failFn(err) ;
                }

                return Promise.reject(err) ;
            })
        }

        return promise ;
    }

    async dispatchRequest(config = {}) {

        const abortController = new AbortController() ;

        const { baseUrl, url, method = 'GET', data, headers, timeout } = config;

        const fullUrl = (`${baseUrl}${url}`)

        let timeoutId ;
        if (timeout) {
            timeoutId = setTimeout(() => abortController.abort(), timeout)
        }

        // Prepare Fetch Options
        const fetchOptions = {
            method: method.toUpperCase(),
            headers: headers,
            signal: abortController.signal,
        };

        // Handle POST/PUT Data (Body)
        if (data) {
            // Automatically stringify JSON if the header is set
            if(headers['Content-Type'] && headers['Content-Type'].includes('application/json')) {
                fetchOptions.body = JSON.stringify(data) ;
            } else {
                fetchOptions.body = data ;
            }
        }


        try {
            const response = await fetch(fullUrl, fetchOptions) ;

            // Fetch doesn't throw on 404/500, so we check ok
            if(!response.ok) {
                throw new Error(`Request failed with status ${response.status}`)
            }

            let responseData ;
            const contentType = response.headers.get("content-type") 
            if(contentType && contentType.indexOf("application/json") !== -1) {
                responseData = await response.json() ;
            } else {
                responseData = await response.text() ;
            }


            return {
                data: responseData,
                status: response.status,
                statusText: response.statusText,
                headers: response.headers,
                config: config
            } ; 
        } catch (error) {
            if(error.name === "AbortError") {
                throw new Error(`Timeout of ${timeout}ms exceeded`)
            }
            throw error ;
        } finally {
            if (timeoutId) clearTimeout(timeoutId) ;
        }
    }


    async get(url, config={}) {
        return this.request(url, { ...config, method: "GET" })
        // return this.dispatchRequest({url, config:{ ...config, method: 'GET' }})
    }

    async post(url, data={}, config={}) {
        return this.request(url, {data, ...config, method: "POST"});
    }

    async put(url, data, config = {}) {
        return this.request(url, {data, ...config, method: "PUT"})
    }

    async delete(url, config = {}) {
        return this.request(url, {...config, method: "DELETE"})
    }


    addRequestInterceptors(successFn, failFn) {
        this.requestInterceptors.push({ successFn, failFn })
    }

    addResponseInterceptors(successFn, failFn) {
        this.responseInterceptors.push({ successFn, failFn })
    }
}

function create(config) {
    return new Fetchify(config) ;
}

export default {
    create,
}