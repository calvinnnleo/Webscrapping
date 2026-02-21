import { Link } from "react-router-dom";

export function NotFound() {
    return (
        <div className="min-h-screen flex flex-col items-center justify-center text-center px-6">
            <h1 className="text-8xl font-black text-gray-200 mb-4">404</h1>
            <h2 className="text-2xl font-bold mb-2">Halaman tidak ditemukan</h2>
            <p className="text-gray-500 mb-8">
                Halaman yang Anda cari tidak ada atau telah dipindahkan.
            </p>
            <Link
                to="/"
                className="px-6 py-3 bg-black text-white font-semibold rounded-lg hover:bg-gray-800 transition-all"
            >
                Kembali ke Beranda
            </Link>
        </div>
    );
}
