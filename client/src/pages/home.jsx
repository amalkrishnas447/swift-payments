import { useState } from "react";
import { Link } from "react-router-dom";

const Home = () => {
  return (
    <div className="bg-[#0B1F3A] text-white p-4 min-h-screen ">
          <div className="flex items-center justify-between">
                 <h1 className="text-2xl fond-bold ml-5">Swift Payments</h1>
 
                  <ul className="flex gap-16 items-center mr-20">
                      <li className="cursor-pointer hover:text-blue-300">Home </li>
                      <li className="cursor-pointer hover:text-blue-300">Accounts</li>
                      <li className="cursor-pointer hover:text-blue-300">Send Money</li>
                      <li className="cursor-pointer hover:text-blue-300">Deposits</li>
                      <li className="cursor-pointer hover:text-blue-300">About Swift</li>
                  </ul>

                   
          </div>

             
<div className="flex items-center justify-center mt-52">
    <ul className="flex gap-18">

        <li>
            <Link
                to="/send-money"
                className="border-2 p-4 rounded-2xl cursor-pointer"
            >
                Send Money
            </Link>
        </li>

        <li>
            <Link
                to="/check-balance"
                className="border-2 p-4 rounded-2xl cursor-pointer"
            >
                Check Balance
            </Link>
        </li>

        <li>
            <Link
                to="/account-number"
                className="border-2 p-4 rounded-2xl cursor-pointer"
            >
                Account Number
            </Link>
        </li>

    </ul>
</div>

    </div>  

              
            
        
  )
}

export default Home