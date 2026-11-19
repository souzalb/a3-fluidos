"""Entry point para servidores que fornecem a porta pela variável PORT."""
import os
import uvicorn

if __name__ == '__main__':
    uvicorn.run('backend.main:app', host=os.environ.get('HOST', '0.0.0.0'), port=int(os.environ.get('PORT', '8000')))
