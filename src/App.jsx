import React, { useState, useEffect } from 'react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer 
} from 'recharts';
import './index.css';

const COINGECKO_API = 'https://api.coingecko.com/api/v3';

function App() {
  const [cryptoList, setCryptoList] = useState([]);
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedCoin, setSelectedCoin] = useState("bitcoin");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const loadInitialData = async () => {
      try {
        setError(null);
        const listRes = await fetch(`${COINGECKO_API}/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=12&page=1&sparkline=false`);
        if (!listRes.ok) throw new Error('Falha ao carregar dados');
        const listData = await listRes.json();
        setCryptoList(listData);
        // Pequeno delay para evitar 429 (rate limit) ao fazer duas requisições seguidas
        await new Promise((r) => setTimeout(r, 600));
        fetchChartData('bitcoin');
      } catch (err) {
        setError(err.message || 'Erro ao conectar. Verifique a internet.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadInitialData();
  }, []);

  const fetchChartData = async (coinId) => {
    try {
      const res = await fetch(`${COINGECKO_API}/coins/${coinId}/market_chart?vs_currency=usd&days=7`);
      const data = await res.json();

      if (!res.ok) {
        // 429 Too Many Requests: não atualiza o gráfico, evita .map() em undefined
        return;
      }

      const prices = data?.prices;
      if (!Array.isArray(prices)) {
        setChartData([]);
        setSelectedCoin(coinId);
        return;
      }

      const formattedData = prices.map(price => ({
        time: new Date(price[0]).toLocaleDateString([], { day: '2-digit', month: 'short' }),
        price: price[1]
      }));
      setChartData(formattedData);
      setSelectedCoin(coinId);
      setError(null);
    } catch (err) {
      console.error(err);
      setChartData((prev) => prev);
      setSelectedCoin(coinId);
    }
  };

  const filteredList = cryptoList.filter((coin) =>
    coin.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    coin.symbol.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="loading"><p className="error-msg">{error}</p></div>;

  return (
    <div className="app">
      <header className="header">
        <h1>Crypto <span className="yellow">Tracker</span></h1>
        <div className="search-section">
          <input
            type="text"
            className="search-input"
            placeholder="Buscar moeda..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </header>

      <div className="chart-container">
        <div className="chart-header">
          <h2>{selectedCoin.toUpperCase()} <span className="yellow">7D History</span></h2>
        </div>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
            <XAxis dataKey="time" stroke="#a0a0a0" fontSize={12} tickMargin={10} axisLine={false} tickLine={false} />
            <YAxis 
              stroke="#a0a0a0" 
              fontSize={12} 
              domain={['auto', 'auto']} 
              tickFormatter={(value) => `$${value.toLocaleString()}`}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip 
              contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #f3ba2f', borderRadius: '8px' }}
              itemStyle={{ color: '#f3ba2f' }}
              labelStyle={{ color: '#fff' }}
            />
            <Line 
              type="monotone" 
              dataKey="price" 
              stroke="#f3ba2f" 
              strokeWidth={3} 
              dot={false} 
              animationDuration={1500}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <main className="crypto-container">
        <div className="crypto-grid">
          {filteredList.map((coin) => (
            <div 
              className={`crypto-card ${selectedCoin === coin.id ? 'active-card' : ''}`} 
              key={coin.id}
              onClick={() => fetchChartData(coin.id)}
            >
              <div className="card-header">
                <img src={coin.image} alt={coin.name} />
                <div>
                  <h3>{coin.name}</h3>
                  <span className="symbol">{coin.symbol.toUpperCase()}</span>
                </div>
              </div>
              <div className="card-body">
                <p className="current-price">${coin.current_price.toLocaleString()}</p>
                <p className={`change ${coin.price_change_percentage_24h < 0 ? 'neg' : 'pos'}`}>
                  {coin.price_change_percentage_24h > 0 ? '▲' : '▼'} 
                  {Math.abs(coin.price_change_percentage_24h).toFixed(2)}%
                </p>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

export default App;